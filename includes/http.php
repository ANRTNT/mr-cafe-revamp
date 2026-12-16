<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';

/**
 * Sends baseline HTTP security headers equivalent to Helmet defaults.
 */
function send_security_headers(): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: no-referrer');
    header(
        "Content-Security-Policy: default-src 'self'; " .
        "script-src 'self'; " .
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " .
        "font-src 'self' https://fonts.gstatic.com; " .
        "img-src 'self' data:; " .
        "frame-src 'self' https://www.google.com https://maps.google.com https://neshan.org https://*.neshan.org;"
    );
}

/**
 * Applies CORS headers for public endpoints using ALLOWED_ORIGINS.
 */
function send_public_cors_headers(): void
{
    $raw = env('ALLOWED_ORIGINS', '*') ?? '*';
    $allowed = array_values(array_filter(array_map('trim', explode(',', $raw))));
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if (in_array('*', $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . ($origin !== '' ? $origin : '*'));
        if ($origin !== '') {
            header('Vary: Origin');
        }
    } elseif ($origin !== '' && in_array($origin, $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
    }

    header('Access-Control-Allow-Methods: GET, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}

/**
 * Emits a JSON response with UTF-8 encoding and exits.
 */
function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Reads and decodes a JSON request body (capped at 200 KB).
 */
function get_json_body(): array
{
    $raw = file_get_contents('php://input', false, null, 0, 204801);
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    if (strlen($raw) > 204800) {
        json_response(['error' => 'حجم درخواست بیش از حد مجاز است.'], 413);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        json_response(['error' => 'ساختار JSON نامعتبر است.'], 400);
    }
    return $decoded;
}

/**
 * Resolves the client IP address, honoring a single trusted reverse proxy hop if present.
 */
function get_client_ip(): string
{
    $forwarded = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    if ($forwarded !== '') {
        $parts = array_map('trim', explode(',', $forwarded));
        $candidate = $parts[0] ?? '';
        if (filter_var($candidate, FILTER_VALIDATE_IP)) {
            return $candidate;
        }
    }
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}
