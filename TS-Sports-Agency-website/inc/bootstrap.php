<?php
/* ============================================================
   TS Sports Agency — core: config, database, helpers
   ============================================================ */
declare(strict_types=1);

const APP_ROOT   = __DIR__ . '/..';
const DATA_DIR   = APP_ROOT . '/data';
// The database file gets a random name on first run, so it can't be guessed and downloaded
// even on servers that ignore .htaccess (e.g. nginx). The name is kept in a PHP file that can't be read as text.
define('DB_FILE', (function () {
    $nameFile = DATA_DIR . '/db-name.php';
    if (is_file($nameFile)) return DATA_DIR . '/' . (require $nameFile);
    if (!is_dir(DATA_DIR)) @mkdir(DATA_DIR, 0755, true);
    $name = 'ts_' . bin2hex(random_bytes(12)) . '.sqlite';
    file_put_contents($nameFile, "<?php return '$name';\n");
    return DATA_DIR . '/' . $name;
})());
const UPLOAD_DIR = APP_ROOT . '/uploads';
const MAX_UPLOAD = 8 * 1024 * 1024; // 8 MB

// Predefined admin login (created on first run). Change it after first login.
const DEFAULT_ADMIN_USER = 'admin';
const DEFAULT_ADMIN_PASS = 'TSAgency@2026';

date_default_timezone_set('Africa/Blantyre');
ini_set('display_errors', '0');
error_reporting(E_ALL);
// Errors are written to a private log in /data and visitors see a short message instead of a blank page.
ini_set('log_errors', '1');
ini_set('error_log', DATA_DIR . '/errors-' . substr(md5(__DIR__), 0, 12) . '.log');
register_shutdown_function(function () {
    $e = error_get_last();
    if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true) && !headers_sent()) {
        http_response_code(500);
        echo '<!DOCTYPE html><meta charset="utf-8"><title>Something went wrong</title><body style="font-family:system-ui;background:#070A1C;color:#F4F5FA;display:grid;place-items:center;min-height:100vh;margin:0"><div style="max-width:520px;padding:30px"><h1 style="margin:0 0 12px">Something went wrong</h1><p>The page could not be completed. The error has been logged in the website’s <b>data</b> folder (errors-….log). Go back and try again.</p><p><a style="color:#D4AF5A" href="javascript:history.back()">← Go back</a></p></div>';
    }
});

/* ---------- Database ---------- */
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    foreach ([DATA_DIR, UPLOAD_DIR, UPLOAD_DIR.'/team', UPLOAD_DIR.'/players', UPLOAD_DIR.'/gallery', UPLOAD_DIR.'/site'] as $d) {
        if (!is_dir($d)) @mkdir($d, 0755, true);
    }
    $fresh = !file_exists(DB_FILE);
    $pdo = new PDO('sqlite:' . DB_FILE, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    migrate($pdo);
    if ($fresh || !$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn()) seed($pdo);
    ensure_settings($pdo);
    upgrade_data($pdo);
    return $pdo;
}

function migrate(PDO $db): void {
    $db->exec("
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT,
        password_hash TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, last_login TEXT);
    CREATE TABLE IF NOT EXISTS team (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT, bio TEXT, photo TEXT,
        sort INTEGER DEFAULT 0, visible INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE, position TEXT, club TEXT,
        nationality TEXT DEFAULT 'Malawi', birth_year INTEGER, foot TEXT, bio TEXT, photo TEXT,
        video_url TEXT, featured INTEGER DEFAULT 0, sort INTEGER DEFAULT 0, visible INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT, icon TEXT DEFAULT 'pen',
        sort INTEGER DEFAULT 0, visible INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS gallery (
        id INTEGER PRIMARY KEY, image TEXT NOT NULL, caption TEXT, sort INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS enquiries (
        id INTEGER PRIMARY KEY, name TEXT, phone TEXT, email TEXT, type TEXT, message TEXT,
        is_read INTEGER DEFAULT 0, ip TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT PRIMARY KEY, attempts INTEGER, last_at INTEGER);
    ");
    // Columns added after the first release
    $cols = array_column($db->query('PRAGMA table_info(team)')->fetchAll(), 'name');
    foreach (['x_name', 'x_url', 'facebook_url', 'instagram_url'] as $c)
        if (!in_array($c, $cols, true)) $db->exec("ALTER TABLE team ADD COLUMN $c TEXT");
}

/** One-time data fixes for sites created by earlier versions. Each step runs once. */
function upgrade_data(PDO $db): void {
    $v = (int)$db->query("SELECT value FROM settings WHERE key='data_version'")->fetchColumn();
    $steps = [
        1 => ["UPDATE players SET position='Coach' WHERE position='Goalkeeper coach'",
              "UPDATE settings SET value='assets/img/logo-crest.png' WHERE key='logo' AND value='assets/img/logo.png'"],
        2 => ["UPDATE team SET photo='assets/img/team/dyson-musa.jpg' WHERE name='Dyson Musa' AND COALESCE(photo,'')=''",
              "UPDATE team SET photo='assets/img/team/geoffrey-taumbe-office.jpg' WHERE photo='assets/img/team/geofrey-taumbe.jpg' OR (name LIKE 'Geof%Taumbe' AND COALESCE(photo,'')='')",
              "UPDATE team SET x_name='King Tau' WHERE name LIKE 'Geof%Taumbe' AND COALESCE(x_name,'')=''"],
        3 => ["UPDATE team SET facebook_url='https://www.facebook.com/geof.mustafa1' WHERE name LIKE 'Geof%Taumbe' AND COALESCE(facebook_url,'')=''",
              "UPDATE team SET facebook_url='https://www.facebook.com/dysonkondeni.musa' WHERE name LIKE 'Dyson%Musa' AND COALESCE(facebook_url,'')=''"],
        4 => ["UPDATE team SET bio='Leads talent identification, finding and tracking promising players across Malawi. Studied at Amity University and previously worked as Administration and Business Development Manager at Litto Consultancy; currently also works with the Malawi Government. From Nkhotakota, based in Lilongwe.' WHERE name LIKE 'Dyson%Musa' AND bio='Leads talent identification, finding and tracking promising players across Malawi.'"],
    ];
    foreach ($steps as $n => $sqls) {
        if ($v >= $n) continue;
        foreach ($sqls as $q) $db->exec($q);
        $db->prepare("INSERT INTO settings(key,value) VALUES('data_version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")->execute([(string)$n]);
    }
}

function ensure_settings(PDO $db): void {
    $s = $db->prepare('INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)');
    foreach ([
        'site_name'   => 'TS Sports Agency',
        'tagline'     => 'FIFA-licensed football agents · Malawi',
        'hero_line1'  => 'Malawian talent.',
        'hero_outline'=> 'World',
        'hero_line2'  => 'stage.',
        'hero_text'   => 'We represent Malawi’s footballers and open doors to the right clubs, at home and abroad, with contracts that protect the player.',
        'about_intro' => 'TS Sports Agency is a pioneering football agency for Malawi, led by two FIFA-licensed agents under the 2023 FIFA Football Agent Regulations.',
        'about_story' => "TS Sports Agency represents footballers in Malawi and works to connect them with clubs at home and abroad.\n\nTalented players in Malawi often have no one in their corner when clubs come calling. We exist to be that person: licensed, accountable and focused on the player’s long-term career rather than a quick deal.",
        'motto'       => 'Protect the player. Get the contract right. Open the right door at the right time.',
        'phone_1'     => '+265 881 618 041',
        'phone_2'     => '+265 999 515 212',
        'phone_3'     => '+265 888 58 58 91',
        'whatsapp'    => '+265 881 618 041',
        'email'       => 'info@clarkesattorneys.mw',
        'address'     => "Post Office Box X273\nLilongwe, Malawi",
        'facebook'    => 'https://web.facebook.com/profile.php?id=61571778691574',
        'x'           => '', 'instagram' => '', 'tiktok' => '', 'youtube' => '',
        'logo'        => 'assets/img/logo-crest.png',
        'hero_home'   => 'assets/img/hero-home.jpg',
        'hero_about'  => 'assets/img/hero-about.jpg',
        'hero_players'=> 'assets/img/hero-players.jpg',
        'default_password' => '1',
        'people_word' => 'Clients',
        'agents_line' => '',
        'stat_scouts' => '1',
        'stat_scouts_label' => 'Chief scout nationwide',
        'fifa_title'  => 'Licensed and regulated',
        'fifa_text'   => 'Our agents hold licences under the FIFA Football Agent Regulations (2023). Every player we represent signs a written representation agreement setting out exactly what we do for them.',
        'principles'  => "Protect the player | The player’s interests come first in every conversation, every clause and every decision.\nGet the contract right | Pay, bonuses, release clauses and payment terms negotiated carefully and checked before anything is signed.\nThe right club, the right time | A move should fit the player’s stage of development, not just the first offer on the table.",
        'steps'       => "Scouting | Our chief scout identifies and follows promising players across Malawi.\nAgreement | We sign a written representation agreement in line with FIFA regulations.\nOpportunities | We introduce the player to clubs and arrange trials.\nNegotiation | We negotiate the contract terms and check every clause.\nOngoing support | We stay involved, handling club relations and communication.",
    ] as $k => $v) $s->execute([$k, $v]);
}

function seed(PDO $db): void {
    $db->beginTransaction();
    ensure_settings($db);

    $db->prepare('INSERT INTO users(username,name,password_hash) VALUES(?,?,?)')
       ->execute([DEFAULT_ADMIN_USER, 'Administrator', password_hash(DEFAULT_ADMIN_PASS, PASSWORD_DEFAULT)]);

    $t = $db->prepare('INSERT INTO team(name,role,bio,photo,sort) VALUES(?,?,?,?,?)');
    $t->execute(['Geofrey Taumbe', 'Director · FIFA-licensed agent', 'Director and co-head of the agency, representing players in contract negotiations and transfers.', 'assets/img/team/geoffrey-taumbe-office.jpg', 1]);
    $t->execute(['Dyson Sikwese', 'FIFA-licensed agent', 'Co-head of the agency, representing players in contract negotiations and transfers.', null, 2]);
    $t->execute(['Dyson Musa', 'Chief scout', 'Leads talent identification, finding and tracking promising players across Malawi. Studied at Amity University and previously worked as Administration and Business Development Manager at Litto Consultancy; currently also works with the Malawi Government. From Nkhotakota, based in Lilongwe.', 'assets/img/team/dyson-musa.jpg', 3]);

    $sv = $db->prepare('INSERT INTO services(title,description,icon,sort) VALUES(?,?,?,?)');
    $i = 0;
    foreach ([
        ['Contract negotiation', 'Advice and support on transfer and employment contracts: remuneration, release clauses, payment structures, bonuses and benefits.', 'pen'],
        ['Legal advice', 'Legal advice and opinion on the matters that affect a player’s career and contracts.', 'scale'],
        ['Job placement', 'Finding the right club and the right role for each player we represent.', 'brief'],
        ['Transfers', 'Facilitating transfers between clubs, from first contact to the signed deal.', 'plane'],
        ['Club relations', 'Acting as intermediary to keep a strong, healthy relationship between club and player.', 'shake'],
        ['Trials', 'Organising and facilitating trials with clubs in Malawi and abroad.', 'cone'],
        ['Communication', 'Handling all communication relating to a player’s transfer or employment.', 'chat'],
        ['Representation', 'Representing players at meetings, so they never sit across the table alone.', 'meet'],
        ['Introductions', 'Introducing players to clubs with a view to a transfer or new contract.', 'link'],
    ] as [$a, $b, $c]) $sv->execute([$a, $b, $c, ++$i]);

    // Players: photos and facts from the agency's Facebook posts
    $p = $db->prepare('INSERT INTO players(name,slug,position,club,bio,photo,featured,sort) VALUES(?,?,?,?,?,?,?,?)');
    $P = 'assets/img/players/';
    $players = [
        ['MacDonald Lameck', null, null, "Winner of the 2026 Castel Lager Premiership.\n\nNamed in the Men's Best 11 Team of the Year for the 2025 season at the Football Association of Malawi (FAM) awards in Blantyre.\n\nCalled up to the senior national team (the Flames) provisional squad for the Africa Cup of Nations qualifiers.", 'macdonald-lameck', 1],
        ['Moses Banda', 'Midfielder', 'Ekhaya FC', "Continues to show his quality in midfield for Ekhaya FC, bringing composure, tactical awareness and determination to every performance.\n\nWinner of the Top 8 Cup with Ekhaya FC.", 'moses-banda', 1],
        ['Precious Masamba', 'Goalkeeper', null, "Called up to the Malawi U-23 squad for the 2027 U-23 Africa Cup of Nations qualifiers against Eswatini.\n\nAlso named in the senior national team (the Flames) provisional squad for the Africa Cup of Nations qualifiers.", 'precious-masamba', 1],
        ['Promise Kamwendo', null, null, "Named in the Men's Best 11 Team of the Year for the 2025 season at the Football Association of Malawi (FAM) awards in Blantyre.", 'promise-kamwendo', 1],
        ['Charles Mafaiti', null, 'Ekhaya FC', 'Winner of the Top 8 Cup with Ekhaya FC.', 'charles-mafaiti', 0],
        ['Binwell Katinji', 'Defender', 'Chicken Inn FC (Zimbabwe)', "Malawian defender who joined Zimbabwe Premier Soccer League side Chicken Inn FC from Silver Strikers.\n\nSelected in the ZPSL Team of the Week in his first week in Zimbabwe.", 'binwell-katinji', 0],
        ['Joshua Waka', 'Goalkeeper', 'Ekhaya FC', 'Talented goalkeeper for Ekhaya FC, previously with Blue Eagles FC. Welcomed to the TS Sports Agency family.', 'joshua-waka', 0],
        ['Davies Phiri', null, null, 'Man of the Match award winner in the Airtel Top 8.', 'davies-phiri', 0],
        ['Stain Matengere Jnr', null, null, null, 'stain-matengere-jnr', 0],
        ['Madalitso Maso', null, null, null, 'madalitso-maso', 0],
        ['Mabuchi Msiska', null, null, null, 'mabuchi-msiska', 0],
        ['Auspicious Kadzongola', null, null, null, 'auspicious-kadzongola', 0],
        ['Sibusiso Padambo', 'Coach', 'Ekhaya FC', 'Appointed Goalkeeper Trainer at Ekhaya Football Club.', 'sibusiso-padambo', 0],
    ];
    $i = 0;
    foreach ($players as [$n, $pos, $club, $bio, $img, $feat])
        $p->execute([$n, unique_slug($db, $n), $pos, $club, $bio, $P . $img . '.jpg', $feat, ++$i]);
    foreach (['Precious Sambani','Paul Master','Geofrey Sumani','John Banda Jnr','Blessings Singini','Khumbo Mhone',
              'Emmanuel Saviel Jnr','Edson Kadenge','Leo Kachikho','Sly Anthony'] as $n)
        $p->execute([$n, unique_slug($db, $n), null, null, null, null, 0, ++$i]);

    // Gallery: the agency's own Facebook posts, newest first
    $g = $db->prepare('INSERT INTO gallery(image,caption,sort) VALUES(?,?,?)');
    $i = 0;
    foreach ([
        ['moses-spotlight', 'Player spotlight: Moses Banda, midfielder for Ekhaya FC'],
        ['congrats-lameck-castel', 'Congratulations to MacDonald Lameck on winning the 2026 Castel Lager Premiership'],
        ['callup-flames-fb', 'Call-up alert: Precious Masamba and MacDonald Lameck named in the Flames provisional squad'],
        ['callup-u23-fb', 'Call-up alert: Precious Masamba called up to the Malawi U-23 squad'],
        ['birthday-padambo', 'Happy birthday, Sibusiso Padambo'],
        ['birthday-maso', 'Happy birthday, Madalitso Maso'],
        ['birthday-kadzongola', 'Happy birthday, Auspicious Kadzongola'],
        ['mothers-day', 'Happy Mothers Day from TS Sports Agency'],
        ['birthday-lameck', 'Happy birthday, MacDonald Lameck'],
        ['birthday-kamwendo', 'Happy birthday, Promise Kamwendo'],
        ['birthday-phiri-fb', 'Happy birthday, Davies Phiri'],
        ['birthday-banda-fb', 'Happy birthday, Moses Banda'],
        ['welcome-waka', 'Welcome to the family: goalkeeper Joshua Waka'],
        ['congrats-padambo-gk-trainer', 'Sibusiso Padambo appointed Goalkeeper Trainer at Ekhaya FC'],
        ['congrats-mafaiti-top8', 'Charles Mafaiti wins the Top 8 Cup with Ekhaya FC'],
        ['congrats-banda-top8', 'Moses Banda wins the Top 8 Cup with Ekhaya FC'],
        ['padambo-bench', 'Sibusiso Padambo on the bench'],
        ['padambo-stadium', 'Sibusiso Padambo at the stadium'],
        ['padambo-portrait', 'Sibusiso Padambo'],
        ['birthday-director-taumbe', 'Happy birthday to our director, GM Taumbe'],
        ['lameck-celebrating', 'MacDonald Lameck celebrates'],
        ['birthday-mafaiti', 'Happy birthday, Charles Mafaiti'],
        ['birthday-masamba', 'Happy birthday, Precious Masamba'],
        ['easter', 'Happy Easter from TS Sports Agency'],
        ['birthday-matengere', 'Happy birthday, Stain Matengere Jr'],
        ['birthday-msiska', 'Happy birthday, Mabuchi Msiska'],
        ['eid', 'Eid Mubarak from TS Sports Agency'],
        ['friendly-match', 'TS Sports Agency presents a friendly match: Extreme FC vs Masters FC at Mchinji Mini Stadium'],
        ['katinji-team-of-week', 'Binwell Katinji named in the ZPSL Team of the Week'],
        ['fam-best11-kamwendo-lameck', "Promise Kamwendo and MacDonald Lameck named in the FAM 2025 Men's Best 11"],
        ['katinji-chicken-inn', 'Binwell Katinji joins Chicken Inn FC in Zimbabwe'],
        ['two-players', 'TS Sports Agency clients on the pitch'],
    ] as [$f, $c]) $g->execute(["assets/img/gallery/$f.jpg", $c, ++$i]);
    $db->commit();
}

/* ---------- Helpers ---------- */
function e(?string $s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function nl2p(?string $s): string {
    $parts = preg_split('/\n\s*\n/', trim((string)$s));
    return implode('', array_map(fn($p) => '<p>' . nl2br(e(trim($p))) . '</p>', array_filter($parts)));
}
function settings(): array {
    static $cache = null;
    if ($cache === null) $cache = db()->query('SELECT key,value FROM settings')->fetchAll(PDO::FETCH_KEY_PAIR);
    return $cache;
}
function setting(string $k, string $default = ''): string { return (string)(settings()[$k] ?? $default); }
function save_setting(string $k, string $v): void {
    db()->prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')->execute([$k, $v]);
}
function tel(string $p): string { return 'tel:' . preg_replace('/[^\d+]/', '', $p); }
function wa(string $p): string { return 'https://wa.me/' . preg_replace('/\D/', '', $p); }
function slugify(string $s): string {
    $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $s), '-'));
    return $s ?: 'item';
}
function unique_slug(PDO $db, string $name, ?int $ignoreId = null): string {
    $base = slugify($name); $slug = $base; $n = 2;
    while (true) {
        $q = $db->prepare('SELECT id FROM players WHERE slug=? AND id IS NOT ?');
        $q->execute([$slug, $ignoreId]);
        if (!$q->fetch()) return $slug;
        $slug = $base . '-' . $n++;
    }
}
function initials(string $n): string {
    $w = preg_split('/\s+/', trim(preg_replace('/\bJnr\b/i', '', $n)));
    return strtoupper(implode('', array_map(fn($x) => mb_substr($x, 0, 1), array_slice($w, 0, 2))));
}
function youtube_embed(?string $url): ?string {
    if (!$url) return null;
    if (preg_match('~(?:youtu\.be/|youtube\.com/(?:watch\?v=|embed/|shorts/))([\w-]{11})~', $url, $m))
        return 'https://www.youtube-nocookie.com/embed/' . $m[1];
    return null;
}

/* ---------- Image uploads (re-encoded with GD, so nothing but pixels is stored) ---------- */
function upload_image(array $file, string $sub, int $maxW = 1600): array {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return [null, null];
    if ($file['error'] !== UPLOAD_ERR_OK) return [null, 'The upload failed. Try a smaller image.'];
    if ($file['size'] > MAX_UPLOAD) return [null, 'Image is larger than 8 MB.'];
    $info = @getimagesize($file['tmp_name']);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true))
        return [null, 'Upload a JPG, PNG or WebP image.'];
    // Hosts without the GD extension: keep the original file (already verified as a real image above)
    if (!function_exists('imagecreatetruecolor')) {
        $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$info[2]];
        $rel = "uploads/$sub/" . bin2hex(random_bytes(10)) . ".$ext";
        if (!@move_uploaded_file($file['tmp_name'], APP_ROOT . "/$rel") && !@copy($file['tmp_name'], APP_ROOT . "/$rel"))
            return [null, 'The image could not be saved. Check that the uploads folder is writable.'];
        return [$rel, null];
    }
    $src = match ($info[2]) {
        IMAGETYPE_JPEG => @imagecreatefromjpeg($file['tmp_name']),
        IMAGETYPE_PNG  => @imagecreatefrompng($file['tmp_name']),
        IMAGETYPE_WEBP => @imagecreatefromwebp($file['tmp_name']),
    };
    if (!$src) return [null, 'That image could not be read.'];
    if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {          // fix phone rotation
        $o = @exif_read_data($file['tmp_name'])['Orientation'] ?? 1;
        if ($o == 3) $src = imagerotate($src, 180, 0);
        if ($o == 6) $src = imagerotate($src, -90, 0);
        if ($o == 8) $src = imagerotate($src, 90, 0);
    }
    $w = imagesx($src); $h = imagesy($src);
    if ($w > $maxW) { $nh = (int)round($h * $maxW / $w); $dst = imagescale($src, $maxW, $nh, IMG_BICUBIC); imagedestroy($src); $src = $dst; }
    $keepPng = $info[2] === IMAGETYPE_PNG && $sub === 'site';                         // logos keep transparency
    $name = bin2hex(random_bytes(10)) . ($keepPng ? '.png' : '.jpg');
    $rel  = "uploads/$sub/$name";
    if (!is_dir(UPLOAD_DIR . "/$sub")) @mkdir(UPLOAD_DIR . "/$sub", 0755, true);
    if (!is_writable(UPLOAD_DIR . "/$sub")) return [null, 'The uploads folder is not writable on this server.'];
    if ($keepPng) { imagesavealpha($src, true); imagepng($src, APP_ROOT . "/$rel", 6); }
    else {
        $bg = imagecreatetruecolor(imagesx($src), imagesy($src));
        imagefill($bg, 0, 0, imagecolorallocate($bg, 255, 255, 255));
        imagecopy($bg, $src, 0, 0, 0, 0, imagesx($src), imagesy($src));
        imagejpeg($bg, APP_ROOT . "/$rel", 84); imagedestroy($bg);
    }
    imagedestroy($src);
    return [$rel, null];
}
function delete_upload(?string $rel): void {
    if (!$rel || !str_starts_with($rel, 'uploads/') || str_contains($rel, '..')) return;
    $f = APP_ROOT . '/' . $rel;
    if (is_file($f)) @unlink($f);
}

/* ---------- Sessions, CSRF, flash ---------- */
function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('ts_admin');
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS']), 'path' => '/']);
    session_start();
}
function csrf_token(): string {
    start_session();
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . csrf_token() . '">'; }
function csrf_ok(): bool { start_session(); return hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'] ?? ''); }
function flash(?string $msg = null, string $type = 'ok'): ?array {
    start_session();
    if ($msg !== null) { $_SESSION['flash'] = [$type, $msg]; return null; }
    $f = $_SESSION['flash'] ?? null; unset($_SESSION['flash']); return $f;
}
function redirect(string $to): never { header('Location: ' . $to); exit; }
function client_ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'; }

/* ---------- Social media ---------- */
const SOCIAL_ICONS = [
  'facebook' => '<path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>',
  'x' => '<path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/>',
  'instagram' => '<path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/>',
  'tiktok' => '<path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>',
  'youtube' => '<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>',
  'whatsapp' => '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>',
];
const SOCIAL_NAMES = ['facebook' => 'Facebook', 'x' => 'X', 'instagram' => 'Instagram', 'tiktok' => 'TikTok', 'youtube' => 'YouTube', 'whatsapp' => 'WhatsApp'];
/** All social platforms as [key, name, url]; url is '' when no link is set yet. WhatsApp uses the WhatsApp number. */
function socials(): array {
    $out = [];
    foreach (SOCIAL_NAMES as $k => $n) {
        $u = $k === 'whatsapp' ? (setting('whatsapp') ? wa(setting('whatsapp')) : '') : setting($k);
        $out[] = [$k, $n, $u];
    }
    return $out;
}
function social_links(string $class = 'socials'): string {
    $h = '';
    foreach (socials() as [$k, $n, $u]) {
        $svg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' . SOCIAL_ICONS[$k] . '</svg>';
        $h .= $u
            ? '<a class="soc soc-' . $k . '" href="' . e($u) . '" target="_blank" rel="noopener" aria-label="' . e($n) . '" title="' . e($n) . '">' . $svg . '</a>'
            : '<span class="soc soc-' . $k . ' is-off" role="img" aria-label="' . e($n) . ' (coming soon)" title="' . e($n) . ' — coming soon">' . $svg . '</span>';
    }
    return $h ? '<div class="' . $class . '">' . $h . '</div>' : '';
}
const PHONE_KEYS = ['phone_1', 'phone_2', 'phone_3'];

/** Asset URL with its file time, so browsers always load the newest version after an update. */
function asset(string $rel, string $prefix = ''): string {
    $f = APP_ROOT . '/' . $rel;
    return $prefix . $rel . (is_file($f) ? '?v=' . filemtime($f) : '');
}

/** What the public site calls the people the agency represents, e.g. "Clients" or "Athletes". */
function people(bool $plural = true, bool $lower = false): string {
    $w = trim(setting('people_word', 'Clients')) ?: 'Clients';
    if (!$plural) $w = preg_replace('/(?<=[a-z])s$/i', '', $w);
    return $lower ? mb_strtolower($w) : $w;
}

/* ---------- Malawi flag motifs ---------- */
/** The red rising sun from the Malawi flag: a half disc with 31 rays. */
function malawi_sun(string $class = 'mw-sun', string $color = '#CE1126'): string {
    $cx = 100; $cy = 100; $r = 30; $rays = '';
    for ($i = 0; $i < 31; $i++) {
        $a = deg2rad(180 - ($i + 0.5) * 180 / 31); $w = deg2rad(2.2);
        $r1 = $r + 6; $r2 = $r + 58;
        $pts = [[$cx + $r1 * cos($a - $w), $cy - $r1 * sin($a - $w)], [$cx + $r2 * cos($a), $cy - $r2 * sin($a)], [$cx + $r1 * cos($a + $w), $cy - $r1 * sin($a + $w)]];
        $rays .= sprintf('M%.1f %.1fL%.1f %.1fL%.1f %.1fZ', ...array_merge(...$pts));
    }
    return '<svg class="' . $class . '" viewBox="0 0 200 100" aria-hidden="true"><path fill="' . $color . '" d="M' . ($cx - $r) . ' ' . $cy . 'A' . $r . ' ' . $r . ' 0 0 1 ' . ($cx + $r) . ' ' . $cy . 'Z' . $rays . '"/></svg>';
}
/** A small Malawi flag. */
function malawi_flag(string $class = 'mw-flag'): string {
    return '<svg class="' . $class . '" viewBox="0 0 30 20" role="img" aria-label="Flag of Malawi"><rect width="30" height="20" fill="#339E35"/><rect width="30" height="13.33" fill="#CE1126"/><rect width="30" height="6.67" fill="#000"/>'
         . '<g transform="translate(15 6.2) scale(.075)"><path fill="#CE1126" d="M-30 0A30 30 0 0 1 30 0Z"/>'
         . implode('', array_map(fn($i) => sprintf('<path fill="#CE1126" d="M%.1f %.1fL%.1f %.1fL%.1f %.1fZ"/>', 36*cos(deg2rad(180-($i+.5)*180/31-2.2)), -36*sin(deg2rad(180-($i+.5)*180/31-2.2)), 70*cos(deg2rad(180-($i+.5)*180/31)), -70*sin(deg2rad(180-($i+.5)*180/31)), 36*cos(deg2rad(180-($i+.5)*180/31+2.2)), -36*sin(deg2rad(180-($i+.5)*180/31+2.2))), range(0, 30)))
         . '</g></svg>';
}

/* ---------- Icons ---------- */
function icon(string $k, string $cls = 'ico'): string {
    $p = [
        'pen'   => '<path d="M10 6h20l8 8v28H10z"/><path d="M30 6v8h8M16 22h16M16 29h16M16 36h9"/>',
        'shake' => '<path d="M4 16l8-4 10 4 6-3 16 5v10l-8 4"/><path d="M4 16v12l10 8 6 4 4-2 4 2 4-3 4 1 2-4-12-10"/><path d="M22 16l-6 6 3 3 7-4"/>',
        'scale' => '<path d="M24 6v36M14 42h20M8 12h32"/><path d="M8 12l-6 14a6 6 0 0012 0zM40 12l-6 14a6 6 0 0012 0z"/>',
        'brief' => '<rect x="5" y="14" width="38" height="26"/><path d="M17 14V8h14v6M5 25h38"/>',
        'plane' => '<path d="M4 26l40-16-10 32-8-12-14-2z"/><path d="M26 30l18-20"/>',
        'cone'  => '<path d="M24 4l12 34H12z"/><path d="M6 42h36M17 24h14M15 31h18"/>',
        'link'  => '<circle cx="14" cy="24" r="8"/><circle cx="34" cy="24" r="8"/><path d="M22 24h4"/>',
        'chat'  => '<path d="M6 8h36v24H20l-10 8v-8H6z"/><path d="M14 18h20M14 24h12"/>',
        'users' => '<circle cx="18" cy="16" r="7"/><path d="M4 40c0-8 6-13 14-13s14 5 14 13"/><circle cx="34" cy="14" r="5"/><path d="M34 25c6 0 10 4 10 11"/>',
        'meet'  => '<rect x="6" y="20" width="36" height="6"/><path d="M10 26v14M38 26v14"/><circle cx="16" cy="11" r="5"/><circle cx="32" cy="11" r="5"/>',
        'ball'  => '<circle cx="24" cy="24" r="20"/><path d="M24 14l8 6-3 10H19l-3-10z"/><path d="M24 4v10M32 20l10-4M29 30l6 9M19 30l-6 9M16 20L6 16"/>',
        'star'  => '<path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z"/>',
        'shield'=> '<path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z"/><path d="M17 24l5 5 9-10"/>',
        'globe' => '<circle cx="24" cy="24" r="20"/><path d="M4 24h40M24 4c6 6 8 13 8 20s-2 14-8 20c-6-6-8-13-8-20s2-14 8-20z"/>',
    ][$k] ?? '';
    return '<svg class="' . $cls . '" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' . $p . '</svg>';
}
const ICON_KEYS = ['pen','scale','brief','plane','shake','cone','chat','meet','link','users','ball','star','shield','globe'];
const POSITIONS = ['Goalkeeper','Defender','Midfielder','Forward','Coach'];
const POSITION_PLURALS = ['Goalkeeper'=>'Goalkeepers','Defender'=>'Defenders','Midfielder'=>'Midfielders','Forward'=>'Forwards','Coach'=>'Coaches'];

/** Parse 'Title | text' lines from a setting. */
function pairs(string $key): array {
    $out = [];
    foreach (preg_split('/\r?\n/', setting($key)) as $line) {
        if (trim($line) === '') continue;
        [$t, $d] = array_pad(array_map('trim', explode('|', $line, 2)), 2, '');
        $out[] = [$t, $d];
    }
    return $out;
}
