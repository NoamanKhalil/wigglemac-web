<?php
/**
 * Wiggle waitlist.
 *
 * Bondi's list (POST https://trybondi.app/api/signup) cannot be reused from this
 * repo. It writes through private code, bondi/bootstrap.php, that lives beside
 * Bondi's public_html and is not in git: database password, mailer, and geo.
 * Its `page` column stores only "beta" or "home", so a Wiggle address posted
 * there would be saved as a Bondi home sign-up.
 *
 * This script is the same shape (name, email, hidden website field, time zone,
 * page) and always tags product "wiggle". Rows are one JSON object per line.
 *
 * Where the file is written, first match wins:
 *   1. $WIGGLE_SIGNUPS_DIR/signups.jsonl
 *   2. the wiggle-signups directory next to this site's folder
 *      (on Hostinger, the domain folder that contains public_html:
 *      .../domains/wigglemac.com/wiggle-signups/signups.jsonl)
 *   3. storage/signups.jsonl inside the site, blocked by storage/.htaccess
 *
 * Noaman reads that file in hPanel File Manager. When the host's mail() works,
 * a copy is also sent to hello@jabble.si. The file is the list either way.
 * Set WIGGLE_SIGNUPS_MAIL=0 to skip the copy. There is no welcome mailer here:
 * Bondi's thank-you email needs the private mail config this repo does not have.
 */

declare(strict_types=1);

function success_message(string $name): string
{
    $join = str_ends_with($name, '.') ? ' ' : '. ';
    return 'You’re on the Wiggle waitlist, ' . $name . $join . 'There’s no download yet. We’ll email this address about early access.';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, 'Join the waitlist from the form on the page.', false);
}

$input = request_input();
if (trim((string)($input['website'] ?? '')) !== '') {
    // Same answer as a real sign-up. Nothing is saved.
    rate_limit(dirname(signup_file()));
    respond(200, 'You’re on the Wiggle waitlist. There’s no download yet. We’ll email this address about early access.', true);
}

$name = trim(preg_replace('/\s+/u', ' ', (string)($input['name'] ?? '')) ?? '');
$email = strtolower(trim((string)($input['email'] ?? '')));
if ($name === '' || mb_strlen($name) > 100) {
    respond(400, 'Enter your name.', false, 'name');
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || preg_match('/[\r\n]/', $email)) {
    respond(400, 'Enter a valid email address.', false, 'email');
}

$timeZone = trim((string)($input['time_zone'] ?? ''));
if ($timeZone !== '' && (!preg_match('#^[A-Za-z0-9_/+-]{1,64}$#', $timeZone))) {
    $timeZone = '';
}

$file = signup_file();
rate_limit(dirname($file));

$now = gmdate('c');
$row = [
    'product' => 'wiggle',
    'email' => $email,
    'name' => $name,
    'page' => page_from_request($input),
    'time_zone' => $timeZone,
    'ip' => client_ip(),
    'created_at' => $now,
    'updated_at' => $now,
];
save_signup($file, $row);
notify($row);
respond(200, success_message($name), true);

function request_input(): array
{
    $length = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($length > 8192) {
        respond(413, 'Couldn’t join the waitlist just now. Try again in a minute.', false);
    }
    $type = $_SERVER['CONTENT_TYPE'] ?? '';
    if (str_contains($type, 'application/json')) {
        $raw = file_get_contents('php://input') ?: '';
        if (strlen($raw) > 8192) {
            respond(413, 'Couldn’t join the waitlist just now. Try again in a minute.', false);
        }
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }
    return $_POST;
}

function wants_json(): bool
{
    $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
    $type = $_SERVER['CONTENT_TYPE'] ?? '';
    return str_contains($type, 'application/json') || str_contains($accept, 'application/json');
}

function respond(int $code, string $message, bool $ok, string $field = ''): never
{
    http_response_code($code);
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    if (wants_json()) {
        header('Content-Type: application/json; charset=utf-8');
        $payload = ['status' => $ok ? 'ok' : 'error', 'message' => $message];
        if ($field !== '') {
            $payload['field'] = $field;
        }
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
        exit;
    }
    header('Content-Type: text/html; charset=utf-8');
    $safe = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $title = $ok ? 'You’re on the waitlist' : 'Waitlist';
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>' . $title . ' · Wiggle</title>'
        . '<link rel="stylesheet" href="/styles.css"></head>'
        . '<body><main><article class="doc"><div class="frame"><div class="narrow">'
        . '<p class="eyebrow">Wiggle</p><h1>' . $title . '</h1>'
        . '<p role="status">' . $safe . '</p>'
        . '<p><a href="/">Back to Wiggle</a></p>'
        . '</div></div></article></main></body></html>';
    exit;
}

function signup_file(): string
{
    $env = getenv('WIGGLE_SIGNUPS_DIR');
    if (is_string($env) && $env !== '') {
        return ensure_dir($env) . '/signups.jsonl';
    }
    $docroot = dirname(__DIR__);
    $parent = dirname($docroot);
    $outside = $parent . '/wiggle-signups';
    $docReal = realpath($docroot) ?: $docroot;
    $parentReal = realpath($parent) ?: '';
    $outsideInsideSite = $parentReal !== '' && str_starts_with($parentReal . '/wiggle-signups', $docReal);
    if ($parentReal !== '' && is_writable($parent) && !$outsideInsideSite) {
        return ensure_dir($outside) . '/signups.jsonl';
    }
    return ensure_dir($docroot . '/storage') . '/signups.jsonl';
}

function ensure_dir(string $dir): string
{
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        respond(500, 'Couldn’t join the waitlist just now. Try again in a minute.', false);
    }
    return $dir;
}

function client_ip(): string
{
    $remote = $_SERVER['REMOTE_ADDR'] ?? '';
    return filter_var($remote, FILTER_VALIDATE_IP) ? $remote : '';
}

function page_from_request(array $input): string
{
    $candidates = [$input['page'] ?? ''];
    $ref = $_SERVER['HTTP_REFERER'] ?? '';
    if (is_string($ref) && $ref !== '') {
        $path = parse_url($ref, PHP_URL_PATH);
        if (is_string($path)) {
            $candidates[] = $path;
        }
    }
    foreach ($candidates as $path) {
        $clean = clean_page($path);
        if ($clean !== null) {
            return $clean;
        }
    }
    return '/';
}

function clean_page(mixed $path): ?string
{
    if (!is_string($path)) {
        return null;
    }
    $path = rawurldecode($path);
    if (strlen($path) > 200 || !str_starts_with($path, '/') || str_contains($path, '..')
        || str_contains($path, '\\') || str_contains($path, '//') || preg_match('/[\s?#]/', $path)
        || !preg_match('#^/[A-Za-z0-9._/-]*$#', $path)) {
        return null;
    }
    return $path;
}

function rate_limit(string $dir): void
{
    $limit = (int)(getenv('WIGGLE_SIGNUPS_LIMIT') ?: 10);
    if ($limit < 1) {
        $limit = 10;
    }
    $window = 3600;
    $path = $dir . '/ratelimit.json';
    $fh = fopen($path, 'c+');
    if ($fh === false) {
        return;
    }
    flock($fh, LOCK_EX);
    $data = json_decode(stream_get_contents($fh) ?: '{}', true);
    if (!is_array($data)) {
        $data = [];
    }
    $key = hash('sha256', client_ip());
    $now = time();
    $hits = [];
    foreach ($data[$key] ?? [] as $hit) {
        if (is_int($hit) && $hit > $now - $window) {
            $hits[] = $hit;
        }
    }
    if (count($hits) >= $limit) {
        flock($fh, LOCK_UN);
        fclose($fh);
        respond(429, 'Too many sign-ups from this network. Try again in an hour.', false);
    }
    $hits[] = $now;
    $data[$key] = $hits;
    rewind($fh);
    ftruncate($fh, 0);
    fwrite($fh, json_encode($data));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
}

function save_signup(string $file, array $row): void
{
    $fh = fopen($file, 'c+');
    if ($fh === false) {
        respond(500, 'Couldn’t join the waitlist just now. Try again in a minute.', false);
    }
    flock($fh, LOCK_EX);
    $lines = [];
    rewind($fh);
    while (($line = fgets($fh)) !== false) {
        $line = trim($line);
        if ($line === '') {
            continue;
        }
        $existing = json_decode($line, true);
        if (is_array($existing) && ($existing['email'] ?? '') === $row['email']) {
            $row['created_at'] = is_string($existing['created_at'] ?? null) ? $existing['created_at'] : $row['created_at'];
            continue;
        }
        $lines[] = $line;
    }
    $lines[] = json_encode($row, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    rewind($fh);
    ftruncate($fh, 0);
    fwrite($fh, implode("\n", $lines) . "\n");
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    @chmod($file, 0600);
}

function notify(array $row): void
{
    if (getenv('WIGGLE_SIGNUPS_MAIL') === '0') {
        return;
    }
    $body = "A Wiggle waitlist sign-up.\n\n"
        . "product: wiggle\n"
        . 'name: ' . $row['name'] . "\n"
        . 'email: ' . $row['email'] . "\n"
        . 'page: ' . $row['page'] . "\n"
        . 'time_zone: ' . $row['time_zone'] . "\n\n"
        . "The list itself is signups.jsonl in the wiggle-signups folder next to the site (or storage/ inside the site if that folder could not be created).\n";
    $headers = "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\nFrom: Wiggle <noreply@wigglemac.com>\r\n";
    @mail('hello@jabble.si', 'Wiggle waitlist', $body, $headers);
}
