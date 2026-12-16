<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/handlers.php';

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
// Support hosting under a subdirectory by stripping everything before /api/ or /health.
if (preg_match('#/(api/.*|health)$#', $uriPath, $matches)) {
    $route = '/' . $matches[1];
} else {
    $route = $uriPath;
}

if ($route === '/health') {
    handle_health();
}

if ($route === '/api/menu') {
    handle_public_menu();
}

if ($route === '/api/auth/login') {
    handle_login();
}

if (preg_match('#^/api/admin/categories(?:/(\d+))?$#', $route, $m)) {
    $id = isset($m[1]) ? (int) $m[1] : null;
    handle_admin_categories($id);
}

if (preg_match('#^/api/admin/items(?:/(\d+))?$#', $route, $m)) {
    $id = isset($m[1]) ? (int) $m[1] : null;
    handle_admin_items($id);
}

if (preg_match('#^/api/orders(?:/(\d+))?$#', $route, $m)) {
    $id = isset($m[1]) ? (int) $m[1] : null;
    handle_orders($id);
}

json_response(['error' => 'Not Found'], 404);
