<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/handlers.php';

$id = null;
if (isset($_GET['id']) && ctype_digit((string) $_GET['id'])) {
    $id = (int) $_GET['id'];
} elseif (!empty($_SERVER['PATH_INFO']) && preg_match('#^/(\d+)$#', $_SERVER['PATH_INFO'], $m)) {
    $id = (int) $m[1];
}

handle_admin_categories($id);
