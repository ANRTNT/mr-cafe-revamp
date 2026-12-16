<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';
require_once __DIR__ . '/http.php';

function base64url_encode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode(string $data): string|false
{
    $remainder = strlen($data) % 4;
    if ($remainder !== 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'), true);
}

/**
 * Parses durations like "12h", "30m", "60s", "7d" or plain integer seconds.
 */
function parse_duration_seconds(string $spec): int
{
    $spec = trim($spec);
    if (ctype_digit($spec)) {
        return (int) $spec;
    }
    if (preg_match('/^(\d+)\s*([smhd])$/i', $spec, $m)) {
        $num = (int) $m[1];
        return match (strtolower($m[2])) {
            's' => $num,
            'm' => $num * 60,
            'h' => $num * 3600,
            'd' => $num * 86400,
        };
    }
    return 43200; // 12h fallback
}

function get_jwt_secret(): string
{
    $secret = env('JWT_SECRET');
    if ($secret === null || $secret === '') {
        throw new RuntimeException('JWT_SECRET is not configured.');
    }
    return $secret;
}

/**
 * Signs an HS256 JWT token.
 */
function jwt_encode(array $claims, int $ttlSeconds): string
{
    $now = time();
    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $payload = array_merge($claims, [
        'iat' => $now,
        'exp' => $now + $ttlSeconds,
    ]);

    $segments = [
        base64url_encode(json_encode($header, JSON_UNESCAPED_UNICODE)),
        base64url_encode(json_encode($payload, JSON_UNESCAPED_UNICODE)),
    ];
    $signingInput = implode('.', $segments);
    $signature = hash_hmac('sha256', $signingInput, get_jwt_secret(), true);
    $segments[] = base64url_encode($signature);

    return implode('.', $segments);
}

/**
 * Verifies and decodes an HS256 JWT token, returning null on invalid/expired tokens.
 */
function jwt_decode(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }

    [$h64, $p64, $s64] = $parts;
    $headerJson = base64url_decode($h64);
    $payloadJson = base64url_decode($p64);
    $signature = base64url_decode($s64);

    if ($headerJson === false || $payloadJson === false || $signature === false) {
        return null;
    }

    $header = json_decode($headerJson, true);
    $payload = json_decode($payloadJson, true);
    if (!is_array($header) || !is_array($payload) || ($header['alg'] ?? '') !== 'HS256') {
        return null;
    }

    $expected = hash_hmac('sha256', $h64 . '.' . $p64, get_jwt_secret(), true);
    if (!hash_equals($expected, $signature)) {
        return null;
    }

    if (!isset($payload['exp']) || time() >= (int) $payload['exp']) {
        return null;
    }

    return $payload;
}

/**
 * Extracts the Bearer token from Apache/Nginx/PHP-FPM authorization headers.
 */
function get_bearer_token(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    if ($header === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (is_array($headers)) {
            foreach ($headers as $k => $v) {
                if (strcasecmp((string) $k, 'Authorization') === 0) {
                    $header = (string) $v;
                    break;
                }
            }
        }
    }

    if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $m)) {
        return $m[1];
    }
    return null;
}

/**
 * Protects admin endpoints; returns decoded JWT claims or terminates with 401.
 */
function require_auth(): array
{
    $token = get_bearer_token();
    if ($token === null) {
        json_response(['error' => 'وارد نشده‌اید. لطفاً دوباره وارد شوید.'], 401);
    }

    try {
        $payload = jwt_decode($token);
    } catch (Throwable) {
        json_response(['error' => 'خطای پیکربندی احراز هویت'], 500);
    }

    if ($payload === null) {
        json_response(['error' => 'نشست شما منقضی شده. دوباره وارد شوید.'], 401);
    }

    return $payload;
}

/**
 * Ensures the login_attempts table exists even if schema.sql predates it.
 */
function ensure_rate_limit_table(PDO $pdo): void
{
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS login_attempts (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            ip_address VARCHAR(45) NOT NULL,
            attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_ip_time (ip_address, attempted_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
}

/**
 * Enforces max 10 login attempts per 15 minutes per IP, matching the original API.
 */
function enforce_login_rate_limit(PDO $pdo, string $ip): void
{
    ensure_rate_limit_table($pdo);

    // Prune expired attempts so the table stays small.
    $pdo->exec('DELETE FROM login_attempts WHERE attempted_at < (NOW() - INTERVAL 15 MINUTE)');

    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts WHERE ip_address = ? AND attempted_at >= (NOW() - INTERVAL 15 MINUTE)'
    );
    $stmt->execute([$ip]);
    $count = (int) $stmt->fetchColumn();

    if ($count >= 10) {
        header('Retry-After: 900');
        json_response([
            'error' => 'تعداد تلاش‌های ورود بیش از حد مجاز است. کمی بعد دوباره امتحان کنید.',
        ], 429);
    }

    $insert = $pdo->prepare('INSERT INTO login_attempts (ip_address) VALUES (?)');
    $insert->execute([$ip]);
}
