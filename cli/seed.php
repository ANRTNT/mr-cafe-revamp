<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

require_once dirname(__DIR__) . '/includes/db.php';

$categories = [
    ['slug' => 'cat-coffee', 'title' => 'قهوه و شیر',   'en_tag' => 'Coffee & Milk',   'sort_order' => 1],
    ['slug' => 'cat-hot',    'title' => 'نوشیدنی گرم',  'en_tag' => 'Hot Drink',       'sort_order' => 2],
    ['slug' => 'cat-cold',   'title' => 'نوشیدنی سرد',  'en_tag' => 'Cold Drink',      'sort_order' => 3],
    ['slug' => 'cat-cake',   'title' => 'کیک و کوکی',   'en_tag' => 'Cakes & Cookies', 'sort_order' => 4],
    ['slug' => 'cat-brew',   'title' => 'دم‌آوری دستی', 'en_tag' => 'Brewed Coffee',   'sort_order' => 5],
];

$beanPrices = static fn (int $arabica, int $mix, int $robusta): array => [
    'عربیکا' => $arabica,
    '۷۰/۳۰' => $mix,
    'روبوستا' => $robusta,
];
$single = static fn (int $price): array => ['عادی' => $price];

$items = [
    'cat-coffee' => [
        ['name' => 'آمریکانو',        'prices' => $beanPrices(90000, 80000, 70000),   'hasShot' => true],
        ['name' => 'کورتادو',         'prices' => $beanPrices(105000, 95000, 85000),  'hasShot' => true],
        ['name' => 'کاپوچینو',        'note' => 'لیوان ۲۲۰', 'prices' => $beanPrices(100000, 90000, 80000), 'hasShot' => true],
        ['name' => 'ترک',             'prices' => $beanPrices(85000, 75000, 65000),   'hasShot' => true],
        ['name' => 'یونانی',          'note' => 'ترک + شیر', 'prices' => $beanPrices(95000, 85000, 75000), 'hasShot' => true],
        ['name' => 'فرانسه',          'prices' => $beanPrices(90000, 80000, 70000),   'hasShot' => true],
        ['name' => 'فرانسه شیر',      'prices' => $beanPrices(100000, 90000, 80000),  'hasShot' => true],
        ['name' => 'لاته',            'prices' => $beanPrices(105000, 95000, 85000),  'hasShot' => true],
        ['name' => 'آفوگاتو',         'note' => 'بستنی + اسپرسو', 'prices' => $beanPrices(135000, 125000, 115000), 'hasShot' => true],
        ['name' => 'کارامل ماکیاتو',  'note' => 'لیوان ۲۲۰', 'prices' => $beanPrices(120000, 110000, 100000), 'hasShot' => true],
        ['name' => 'موکا کارامل',     'prices' => $beanPrices(125000, 115000, 105000), 'hasShot' => true],
    ],
    'cat-hot' => [
        ['name' => 'ماسالا',      'prices' => $single(95000)],
        ['name' => 'نسکافه گلد',  'prices' => $single(80000)],
        ['name' => 'هات چاکلت',   'prices' => $single(110000)],
        ['name' => 'وایت چاکلت',  'prices' => $single(110000)],
        ['name' => 'دارک چاکلت',  'prices' => $single(115000)],
        ['name' => 'دمنوش',       'prices' => $single(70000)],
        ['name' => 'چای دمی',     'note' => 'قند، نبات', 'prices' => $single(55000)],
        ['name' => 'شیر کاکائو',  'prices' => $single(90000)],
        ['name' => 'شیر دارچین',  'prices' => $single(90000)],
        ['name' => 'شیر عسل',     'prices' => $single(95000)],
        ['name' => 'شیر پسته',    'prices' => $single(110000)],
        ['name' => 'ماچا',        'prices' => $single(120000)],
    ],
    'cat-cold' => [
        ['name' => 'کلد برو',            'note' => '۲۳۰cc', 'prices' => $beanPrices(110000, 100000, 90000), 'hasShot' => true],
        ['name' => 'آیس لته',            'prices' => $beanPrices(110000, 100000, 90000),  'hasShot' => true],
        ['name' => 'آیس موکا',           'prices' => $beanPrices(125000, 115000, 105000), 'hasShot' => true],
        ['name' => 'آیس کارامل ماکیاتو', 'prices' => $beanPrices(130000, 120000, 110000), 'hasShot' => true],
        ['name' => 'آیس آمریکانو',       'prices' => $beanPrices(95000, 85000, 75000),    'hasShot' => true],
        ['name' => 'آیس چاکلت',          'prices' => $single(115000)],
        ['name' => 'آیس ماچا',           'prices' => $single(125000)],
    ],
    'cat-cake' => [
        ['name' => 'کیک روز', 'prices' => $single(85000)],
        ['name' => 'کوکی',    'prices' => $single(65000)],
    ],
    'cat-brew' => [
        ['name' => 'V60',    'prices' => $single(500000)],
        ['name' => 'Chemex', 'prices' => $single(155000)],
    ],
];

try {
    $pdo = get_db();

    echo "Seeding categories...\n";
    $categoryIds = [];
    $selectCat = $pdo->prepare('SELECT id FROM categories WHERE slug = ?');
    $insertCat = $pdo->prepare('INSERT INTO categories (slug, title, en_tag, sort_order) VALUES (?, ?, ?, ?)');

    foreach ($categories as $cat) {
        $selectCat->execute([$cat['slug']]);
        $existing = $selectCat->fetch();
        if ($existing) {
            $categoryIds[$cat['slug']] = (int) $existing['id'];
            continue;
        }
        $insertCat->execute([$cat['slug'], $cat['title'], $cat['en_tag'], $cat['sort_order']]);
        $categoryIds[$cat['slug']] = (int) $pdo->lastInsertId();
    }

    echo "Seeding items...\n";
    $selectItem = $pdo->prepare('SELECT id FROM items WHERE category_id = ? AND name = ?');
    $insertItem = $pdo->prepare(
        'INSERT INTO items (category_id, name, note, prices, has_shot_option, shot_extra_price, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)'
    );

    $sort = 0;
    foreach ($items as $slug => $list) {
        foreach ($list as $item) {
            $sort++;
            $catId = $categoryIds[$slug];
            $selectItem->execute([$catId, $item['name']]);
            if ($selectItem->fetch()) {
                continue;
            }
            $insertItem->execute([
                $catId,
                $item['name'],
                $item['note'] ?? null,
                json_encode($item['prices'], JSON_UNESCAPED_UNICODE),
                !empty($item['hasShot']) ? 1 : 0,
                15000,
                $sort,
            ]);
        }
    }

    echo "Done seeding menu.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Seed failed: ' . $e->getMessage() . "\n");
    exit(1);
}
