<?php
declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id');
header('Vary: Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function wiggle_tools(): array
{
    $empty = [
        'type' => 'object',
        'properties' => new stdClass(),
        'additionalProperties' => false,
    ];

    return [
        [
            'name' => 'get_wiggle_overview',
            'description' => 'Return public facts about Wiggle, the early-access Mac assistant on wigglemac.com.',
            'inputSchema' => $empty,
            'annotations' => ['readOnlyHint' => true],
        ],
        [
            'name' => 'get_wiggle_contact',
            'description' => 'Return the public contact details published on wigglemac.com. There is no telephone number or street address.',
            'inputSchema' => $empty,
            'annotations' => ['readOnlyHint' => true],
        ],
        [
            'name' => 'list_wiggle_pages',
            'description' => 'List the main public pages on wigglemac.com.',
            'inputSchema' => $empty,
            'annotations' => ['readOnlyHint' => true],
        ],
    ];
}

function wiggle_tool_text(string $name): ?string
{
    switch ($name) {
        case 'get_wiggle_overview':
            return 'Wiggle is an early-access Mac app from Jabble Super Intelligence Inc. Shake your mouse and it appears at the cursor to chat, screenshot, ask out loud, or replay clicks and typing. Modes: Chat (C), Screenshot (S), Voice (V), Workflow (W). Models: Apple Intelligence, a local model through Ollama, or your own Claude or OpenAI key. No account. No analytics. No price on this site. Early access: email hello@jabble.si.';
        case 'get_wiggle_contact':
            return 'Email: hello@jabble.si. About: https://wigglemac.com/about. Contact: https://wigglemac.com/contact. Company: Jabble Super Intelligence Inc. (https://jabble.si/). This site does not publish a telephone number or a street address.';
        case 'list_wiggle_pages':
            return implode("\n", [
                'https://wigglemac.com/',
                'https://wigglemac.com/about',
                'https://wigglemac.com/contact',
                'https://wigglemac.com/blog/',
                'https://wigglemac.com/privacy.html',
                'https://wigglemac.com/terms.html',
                'https://wigglemac.com/license.html',
                'https://wigglemac.com/refunds.html',
                'https://wigglemac.com/your-data.html',
                'https://wigglemac.com/llms.txt',
                'https://wigglemac.com/index.md',
            ]);
        default:
            return null;
    }
}

function wiggle_rpc_error($id, int $code, string $message): array
{
    return [
        'jsonrpc' => '2.0',
        'id' => $id,
        'error' => [
            'code' => $code,
            'message' => $message,
        ],
    ];
}

function wiggle_handle_rpc($payload)
{
    if (!is_array($payload) || ($payload['jsonrpc'] ?? null) !== '2.0' || !isset($payload['method']) || !is_string($payload['method'])) {
        return wiggle_rpc_error($payload['id'] ?? null, -32600, 'Invalid Request');
    }

    $id = $payload['id'] ?? null;
    $method = $payload['method'];
    $params = $payload['params'] ?? [];
    $isNotification = !array_key_exists('id', $payload);

    if ($method === 'notifications/initialized' || $method === 'notifications/cancelled') {
        return null;
    }

    if ($isNotification) {
        return null;
    }

    if ($method === 'initialize') {
        $requested = is_array($params) ? ($params['protocolVersion'] ?? '2025-06-18') : '2025-06-18';
        $protocol = is_string($requested) && $requested !== '' ? $requested : '2025-06-18';
        return [
            'jsonrpc' => '2.0',
            'id' => $id,
            'result' => [
                'protocolVersion' => $protocol,
                'capabilities' => [
                    'tools' => ['listChanged' => false],
                ],
                'serverInfo' => [
                    'name' => 'wiggle-site',
                    'title' => 'Wiggle site',
                    'version' => '1.0.0',
                ],
                'instructions' => 'Read-only tools for public Wiggle site facts.',
            ],
        ];
    }

    if ($method === 'ping') {
        return [
            'jsonrpc' => '2.0',
            'id' => $id,
            'result' => new stdClass(),
        ];
    }

    if ($method === 'tools/list') {
        return [
            'jsonrpc' => '2.0',
            'id' => $id,
            'result' => [
                'tools' => wiggle_tools(),
            ],
        ];
    }

    if ($method === 'tools/call') {
        $name = is_array($params) ? ($params['name'] ?? '') : '';
        if (!is_string($name) || $name === '') {
            return wiggle_rpc_error($id, -32602, 'Invalid params');
        }
        $text = wiggle_tool_text($name);
        if ($text === null) {
            return wiggle_rpc_error($id, -32602, 'Unknown tool');
        }
        return [
            'jsonrpc' => '2.0',
            'id' => $id,
            'result' => [
                'content' => [
                    ['type' => 'text', 'text' => $text],
                ],
                'isError' => false,
            ],
        ];
    }

    return wiggle_rpc_error($id, -32601, 'Method not found');
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' || $_SERVER['REQUEST_METHOD'] === 'HEAD') {
    header('Content-Type: application/json; charset=utf-8');
    if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') {
        echo json_encode([
            'name' => 'wiggle-site',
            'version' => '1.0.0',
            'transport' => 'streamable-http',
            'endpoint' => '/mcp/',
            'instructions' => 'POST JSON-RPC 2.0 to this endpoint. Methods: initialize, tools/list, tools/call.',
        ], JSON_UNESCAPED_SLASHES);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: GET, POST, OPTIONS');
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$decoded = json_decode($raw === false ? '' : $raw, true);

header('Content-Type: application/json; charset=utf-8');

if ($decoded === null) {
    echo json_encode(wiggle_rpc_error(null, -32700, 'Parse error'));
    exit;
}

if (array_is_list($decoded)) {
    $responses = [];
    foreach ($decoded as $item) {
        $handled = wiggle_handle_rpc($item);
        if ($handled !== null) {
            $responses[] = $handled;
        }
    }
    if ($responses === []) {
        http_response_code(202);
        exit;
    }
    echo json_encode($responses, JSON_UNESCAPED_SLASHES);
    exit;
}

$handled = wiggle_handle_rpc($decoded);
if ($handled === null) {
    http_response_code(202);
    exit;
}

echo json_encode($handled, JSON_UNESCAPED_SLASHES);
