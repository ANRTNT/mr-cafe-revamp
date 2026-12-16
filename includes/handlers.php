<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/http.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/sms.php';

/**
 * Validates and normalizes the item prices map (label => non-negative number).
 * Returns normalized associative array or null if invalid.
 */
function validate_and_normalize_prices(mixed $prices): ?array
{
    if (!is_array($prices) || count($prices) === 0 || array_is_list($prices)) {
        return null;
    }

    $normalized = [];
    foreach ($prices as $key => $value) {
        if (!is_string($key) || trim($key) === '') {
            return null;
        }
        if (is_bool($value) || !is_numeric($value)) {
            return null;
        }
        $num = (float) $value;
        if (!is_finite($num) || $num < 0) {
            return null;
        }
        $normalized[$key] = ($num == (int) $num) ? (int) $num : $num;
    }

    return $normalized;
}

/**
 * Decodes stored JSON prices column safely into an associative object for JSON output.
 */
function decode_prices(mixed $raw): object
{
    if (is_string($raw)) {
        $decoded = json_decode($raw, true);
    } elseif (is_array($raw)) {
        $decoded = $raw;
    } else {
        $decoded = [];
    }
    return (object) (is_array($decoded) ? $decoded : []);
}

/**
 * GET /health
 */
function handle_health(): never
{
    send_security_headers();
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        json_response(['error' => 'Method Not Allowed'], 405);
    }
    json_response(['ok' => true]);
}

/**
 * GET /api/menu — public, read-only active menu grouped by category.
 */
function handle_public_menu(): never
{
    send_security_headers();
    send_public_cors_headers();

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        json_response(['error' => 'Method Not Allowed'], 405);
    }

    try {
        $pdo = get_db();

        $categories = $pdo->query(
            'SELECT id, slug, title, en_tag FROM categories ORDER BY sort_order ASC, id ASC'
        )->fetchAll();

        $items = $pdo->query(
            'SELECT id, category_id, name, note, prices, has_shot_option, shot_extra_price
             FROM items
             WHERE is_active = 1
             ORDER BY sort_order ASC, id ASC'
        )->fetchAll();

        $itemsByCategory = [];
        foreach ($items as $item) {
            $catId = (int) $item['category_id'];
            $itemsByCategory[$catId][] = [
                'id' => (int) $item['id'],
                'name' => $item['name'],
                'note' => $item['note'],
                'prices' => decode_prices($item['prices']),
                'hasShotOption' => (bool) $item['has_shot_option'],
                'shotExtraPrice' => (int) $item['shot_extra_price'],
            ];
        }

        $result = [];
        foreach ($categories as $cat) {
            $catId = (int) $cat['id'];
            $result[] = [
                'slug' => $cat['slug'],
                'title' => $cat['title'],
                'enTag' => $cat['en_tag'],
                'items' => $itemsByCategory[$catId] ?? [],
            ];
        }

        header('Cache-Control: public, max-age=30');
        json_response(['categories' => $result]);
    } catch (Throwable $e) {
        error_log('GET /api/menu failed: ' . $e->getMessage());
        json_response(['error' => 'خطا در دریافت منو'], 500);
    }
}

/**
 * POST /api/auth/login — authenticates admin and issues a JWT.
 */
function handle_login(): never
{
    send_security_headers();

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_response(['error' => 'Method Not Allowed'], 405);
    }

    $body = get_json_body();
    $username = trim((string) ($body['username'] ?? ''));
    $password = (string) ($body['password'] ?? '');

    if ($username === '' || $password === '') {
        json_response(['error' => 'نام کاربری و رمز عبور الزامی است.'], 400);
    }

    try {
        $pdo = get_db();
        enforce_login_rate_limit($pdo, get_client_ip());

        $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
        $stmt->execute([$username]);
        $admin = $stmt->fetch();

        // Constant-time style verification even when user does not exist.
        $dummyHash = '$2y$12$invalidsaltinvalidsaltu123456789012345678901234567890';
        $hash = $admin ? (string) $admin['password_hash'] : $dummyHash;
        $isValid = password_verify($password, $hash);

        if (!$admin || !$isValid) {
            json_response(['error' => 'نام کاربری یا رمز عبور اشتباه است.'], 401);
        }

        $ttl = parse_duration_seconds(env('JWT_EXPIRES_IN', '12h') ?? '12h');
        $token = jwt_encode([
            'sub' => (int) $admin['id'],
            'username' => $admin['username'],
        ], $ttl);

        json_response([
            'token' => $token,
            'username' => $admin['username'],
        ]);
    } catch (Throwable $e) {
        error_log('POST /api/auth/login failed: ' . $e->getMessage());
        json_response(['error' => 'خطای سرور'], 500);
    }
}

/**
 * Protected CRUD for /api/admin/categories(/:id).
 */
function handle_admin_categories(?int $id = null): never
{
    send_security_headers();
    require_auth();

    $method = $_SERVER['REQUEST_METHOD'];

    try {
        $pdo = get_db();

        if ($method === 'GET' && $id === null) {
            $rows = $pdo->query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC')->fetchAll();
            $categories = array_map(static fn (array $r): array => [
                'id' => (int) $r['id'],
                'slug' => $r['slug'],
                'title' => $r['title'],
                'en_tag' => $r['en_tag'],
                'sort_order' => (int) $r['sort_order'],
            ], $rows);
            json_response(['categories' => $categories]);
        }

        if ($method === 'POST' && $id === null) {
            $body = get_json_body();
            $slug = trim((string) ($body['slug'] ?? ''));
            $title = trim((string) ($body['title'] ?? ''));
            $enTag = (string) ($body['en_tag'] ?? '');
            $sortOrder = (int) ($body['sort_order'] ?? 0);

            if ($slug === '' || $title === '') {
                json_response(['error' => 'slug و title الزامی هستند.'], 400);
            }

            try {
                $stmt = $pdo->prepare(
                    'INSERT INTO categories (slug, title, en_tag, sort_order) VALUES (?, ?, ?, ?)'
                );
                $stmt->execute([$slug, $title, $enTag, $sortOrder]);
                json_response(['id' => (int) $pdo->lastInsertId()], 201);
            } catch (PDOException $e) {
                if (($e->errorInfo[1] ?? null) === 1062) {
                    json_response(['error' => 'این slug قبلاً استفاده شده.'], 409);
                }
                throw $e;
            }
        }

        if ($method === 'PUT' && $id !== null) {
            $body = get_json_body();
            $title = array_key_exists('title', $body) ? $body['title'] : null;
            $enTag = array_key_exists('en_tag', $body) ? $body['en_tag'] : null;
            $sortOrder = array_key_exists('sort_order', $body) ? (int) $body['sort_order'] : null;

            $stmt = $pdo->prepare(
                'UPDATE categories
                 SET title = COALESCE(?, title),
                     en_tag = COALESCE(?, en_tag),
                     sort_order = COALESCE(?, sort_order)
                 WHERE id = ?'
            );
            $stmt->execute([$title, $enTag, $sortOrder, $id]);
            json_response(['ok' => true]);
        }

        if ($method === 'DELETE' && $id !== null) {
            $stmt = $pdo->prepare('DELETE FROM categories WHERE id = ?');
            $stmt->execute([$id]);
            json_response(['ok' => true]);
        }

        json_response(['error' => 'Method Not Allowed'], 405);
    } catch (Throwable $e) {
        error_log('Admin categories error: ' . $e->getMessage());
        json_response(['error' => 'خطای سرور'], 500);
    }
}

/**
 * Protected CRUD for /api/admin/items(/:id).
 */
function handle_admin_items(?int $id = null): never
{
    send_security_headers();
    require_auth();

    $method = $_SERVER['REQUEST_METHOD'];

    try {
        $pdo = get_db();

        if ($method === 'GET' && $id === null) {
            $rows = $pdo->query(
                'SELECT i.*, c.title AS category_title, c.slug AS category_slug
                 FROM items i
                 JOIN categories c ON c.id = i.category_id
                 ORDER BY c.sort_order ASC, i.sort_order ASC, i.id ASC'
            )->fetchAll();

            $items = array_map(static fn (array $r): array => [
                'id' => (int) $r['id'],
                'category_id' => (int) $r['category_id'],
                'name' => $r['name'],
                'note' => $r['note'],
                'prices' => decode_prices($r['prices']),
                'has_shot_option' => (int) $r['has_shot_option'],
                'shot_extra_price' => (int) $r['shot_extra_price'],
                'sort_order' => (int) $r['sort_order'],
                'is_active' => (int) $r['is_active'],
                'category_title' => $r['category_title'],
                'category_slug' => $r['category_slug'],
            ], $rows);

            json_response(['items' => $items]);
        }

        if ($method === 'POST' && $id === null) {
            $body = get_json_body();
            $categoryId = (int) ($body['category_id'] ?? 0);
            $name = trim((string) ($body['name'] ?? ''));
            $note = isset($body['note']) && trim((string) $body['note']) !== '' ? trim((string) $body['note']) : null;
            $prices = validate_and_normalize_prices($body['prices'] ?? null);
            $hasShotOption = !empty($body['has_shot_option']) ? 1 : 0;
            $shotExtraPrice = (int) ($body['shot_extra_price'] ?? 15000);
            $sortOrder = (int) ($body['sort_order'] ?? 0);
            $isActive = array_key_exists('is_active', $body) ? (!empty($body['is_active']) ? 1 : 0) : 1;

            if ($categoryId <= 0 || $name === '' || $prices === null) {
                json_response(['error' => 'category_id، name و prices معتبر الزامی هستند.'], 400);
            }

            $stmt = $pdo->prepare(
                'INSERT INTO items (category_id, name, note, prices, has_shot_option, shot_extra_price, sort_order, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $categoryId,
                $name,
                $note,
                json_encode($prices, JSON_UNESCAPED_UNICODE),
                $hasShotOption,
                $shotExtraPrice,
                $sortOrder,
                $isActive,
            ]);

            json_response(['id' => (int) $pdo->lastInsertId()], 201);
        }

        if ($method === 'PUT' && $id !== null) {
            $body = get_json_body();

            if (array_key_exists('prices', $body)) {
                $prices = validate_and_normalize_prices($body['prices']);
                if ($prices === null) {
                    json_response(['error' => 'ساختار prices نامعتبر است.'], 400);
                }
            } else {
                $prices = null;
            }

            $fields = [];
            $params = [];

            if (array_key_exists('category_id', $body)) {
                $fields[] = 'category_id = ?';
                $params[] = (int) $body['category_id'];
            }
            if (array_key_exists('name', $body)) {
                $name = trim((string) $body['name']);
                if ($name === '') {
                    json_response(['error' => 'نام آیتم نمی‌تواند خالی باشد.'], 400);
                }
                $fields[] = 'name = ?';
                $params[] = $name;
            }
            if (array_key_exists('note', $body)) {
                $noteVal = $body['note'];
                $fields[] = 'note = ?';
                $params[] = ($noteVal !== null && trim((string) $noteVal) !== '') ? trim((string) $noteVal) : null;
            }
            if ($prices !== null) {
                $fields[] = 'prices = ?';
                $params[] = json_encode($prices, JSON_UNESCAPED_UNICODE);
            }
            if (array_key_exists('has_shot_option', $body)) {
                $fields[] = 'has_shot_option = ?';
                $params[] = !empty($body['has_shot_option']) ? 1 : 0;
            }
            if (array_key_exists('shot_extra_price', $body)) {
                $fields[] = 'shot_extra_price = ?';
                $params[] = (int) $body['shot_extra_price'];
            }
            if (array_key_exists('sort_order', $body)) {
                $fields[] = 'sort_order = ?';
                $params[] = (int) $body['sort_order'];
            }
            if (array_key_exists('is_active', $body)) {
                $fields[] = 'is_active = ?';
                $params[] = !empty($body['is_active']) ? 1 : 0;
            }

            if ($fields !== []) {
                $params[] = $id;
                $sql = 'UPDATE items SET ' . implode(', ', $fields) . ' WHERE id = ?';
                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
            }

            json_response(['ok' => true]);
        }

        if ($method === 'DELETE' && $id !== null) {
            $stmt = $pdo->prepare('DELETE FROM items WHERE id = ?');
            $stmt->execute([$id]);
            json_response(['ok' => true]);
        }

        json_response(['error' => 'Method Not Allowed'], 405);
    } catch (Throwable $e) {
        error_log('Admin items error: ' . $e->getMessage());
        json_response(['error' => 'خطای سرور'], 500);
    }
}

/**
 * POST /api/orders — public courier order submission (+ owner SMS).
 * GET /api/orders — admin list of orders.
 * PATCH /api/orders?id=... — admin update of order status.
 */
function handle_orders(?int $routeId = null): never
{
    send_security_headers();
    send_public_cors_headers();

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    if ($method === 'POST') {
        $body = read_json_body();
        $name = trim((string) ($body['customerName'] ?? ''));
        $phone = trim((string) ($body['customerPhone'] ?? ''));
        $address = trim((string) ($body['deliveryAddress'] ?? ''));
        $note = trim((string) ($body['note'] ?? ''));
        $items = $body['items'] ?? null;

        if ($name === '' || $phone === '' || $address === '') {
            json_response(['error' => 'نام، شماره تماس و آدرس تحویل الزامی است.'], 400);
        }
        if (!is_array($items) || count($items) === 0) {
            json_response(['error' => 'سبد سفارش خالی است.'], 400);
        }

        $cleanItems = [];
        $totalPrice = 0;
        foreach ($items as $item) {
            if (!is_array($item)) {
                continue;
            }
            $itemName = trim((string) ($item['name'] ?? ''));
            $variant = trim((string) ($item['variant'] ?? ''));
            $qty = max(1, (int) ($item['qty'] ?? 1));
            $unitPrice = max(0, (int) ($item['unitPrice'] ?? 0));
            if ($itemName === '' || $unitPrice <= 0) {
                continue;
            }
            $cleanItems[] = [
                'name' => $itemName,
                'variant' => $variant,
                'qty' => $qty,
                'unitPrice' => $unitPrice,
            ];
            $totalPrice += $unitPrice * $qty;
        }

        if ($cleanItems === []) {
            json_response(['error' => 'آیتم معتبری در سفارش نیست.'], 400);
        }

        try {
            $pdo = get_db();
            $stmt = $pdo->prepare(
                'INSERT INTO orders (customer_name, customer_phone, delivery_address, note, items, total_price)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $name,
                $phone,
                $address,
                $note !== '' ? $note : null,
                json_encode($cleanItems, JSON_UNESCAPED_UNICODE),
                $totalPrice,
            ]);
            $orderId = (int) $pdo->lastInsertId();

            $smsSent = send_owner_order_sms([
                'id' => $orderId,
                'customer_name' => $name,
                'customer_phone' => $phone,
                'delivery_address' => $address,
                'items' => $cleanItems,
                'total_price' => $totalPrice,
            ]);

            if ($smsSent) {
                $pdo->prepare('UPDATE orders SET sms_sent = 1 WHERE id = ?')->execute([$orderId]);
            }

            json_response([
                'ok' => true,
                'orderId' => $orderId,
                'totalPrice' => $totalPrice,
                'smsSent' => $smsSent,
            ], 201);
        } catch (Throwable $e) {
            error_log('POST /api/orders failed: ' . $e->getMessage());
            json_response(['error' => 'خطا در ثبت سفارش'], 500);
        }
    }

    require_auth();
    $id = $routeId ?? (isset($_GET['id']) ? (int) $_GET['id'] : null);

    try {
        $pdo = get_db();

        if ($method === 'GET') {
            $rows = $pdo->query(
                'SELECT id, customer_name, customer_phone, delivery_address, note, items, total_price, status, sms_sent, created_at
                 FROM orders ORDER BY id DESC LIMIT 100'
            )->fetchAll();

            $orders = array_map(static function (array $r): array {
                $decoded = json_decode((string) $r['items'], true);
                return [
                    'id' => (int) $r['id'],
                    'customerName' => $r['customer_name'],
                    'customerPhone' => $r['customer_phone'],
                    'deliveryAddress' => $r['delivery_address'],
                    'note' => $r['note'],
                    'items' => is_array($decoded) ? $decoded : [],
                    'totalPrice' => (int) $r['total_price'],
                    'status' => $r['status'],
                    'smsSent' => (bool) $r['sms_sent'],
                    'createdAt' => $r['created_at'],
                ];
            }, $rows);

            json_response(['orders' => $orders]);
        }

        if (($method === 'PATCH' || $method === 'PUT') && $id !== null) {
            $body = read_json_body();
            $status = (string) ($body['status'] ?? '');
            $allowed = ['pending', 'preparing', 'delivering', 'delivered', 'cancelled'];
            if (!in_array($status, $allowed, true)) {
                json_response(['error' => 'وضعیت سفارش نامعتبر است.'], 400);
            }
            $stmt = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?');
            $stmt->execute([$status, $id]);
            json_response(['ok' => true]);
        }

        json_response(['error' => 'Method Not Allowed'], 405);
    } catch (Throwable $e) {
        error_log('Admin orders error: ' . $e->getMessage());
        json_response(['error' => 'خطای سرور'], 500);
    }
}
