<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';

/**
 * Sends an SMS notification to the cafe owner when a new order is placed.
 * Supports Kavenegar, a custom JSON webhook, or safe no-op when unconfigured.
 */
function send_owner_order_sms(array $order): bool
{
    $provider = strtolower(trim((string) env_get('SMS_PROVIDER', 'none')));
    $ownerPhone = trim((string) env_get('OWNER_PHONE', ''));
    $apiKey = trim((string) env_get('SMS_API_KEY', ''));

    if ($provider === '' || $provider === 'none' || $ownerPhone === '') {
        return false;
    }

    $itemsCount = 0;
    foreach ($order['items'] as $item) {
        $itemsCount += (int) ($item['qty'] ?? 1);
    }

    $message = sprintf(
        "سفارش جدید #%d در مستر کافی\nمشتری: %s (%s)\nتعداد اقلام: %d | مبلغ: %s تومان\nآدرس: %s",
        (int) $order['id'],
        $order['customer_name'],
        $order['customer_phone'],
        $itemsCount,
        number_format((int) $order['total_price']),
        mb_substr((string) $order['delivery_address'], 0, 80)
    );

    if (!function_exists('curl_init')) {
        error_log('SMS skipped: cURL extension is not enabled.');
        return false;
    }

    if ($provider === 'kavenegar' && $apiKey !== '') {
        $url = 'https://api.kavenegar.com/v1/' . rawurlencode($apiKey) . '/sms/send.json';
        $payload = [
            'receptor' => $ownerPhone,
            'message' => $message,
        ];
        $sender = trim((string) env_get('SMS_SENDER', ''));
        if ($sender !== '') {
            $payload['sender'] = $sender;
        }
        return post_sms_request($url, http_build_query($payload), ['Content-Type: application/x-www-form-urlencoded']);
    }

    if ($provider === 'webhook') {
        $webhookUrl = trim((string) env_get('SMS_WEBHOOK_URL', ''));
        if ($webhookUrl === '') {
            return false;
        }
        $payload = json_encode([
            'to' => $ownerPhone,
            'message' => $message,
            'order' => $order,
        ], JSON_UNESCAPED_UNICODE);
        return post_sms_request($webhookUrl, (string) $payload, ['Content-Type: application/json']);
    }

    return false;
}

function post_sms_request(string $url, string $body, array $headers): bool
{
    $ch = curl_init($url);
    if ($ch === false) {
        return false;
    }

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
    ]);

    $response = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($response === false || $status >= 400) {
        error_log("SMS request failed (HTTP {$status}): {$err}");
        return false;
    }

    return true;
}
