<?php
require __DIR__ . '/../inc/bootstrap.php';
start_session();
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

const SESSION_IDLE = 2 * 60 * 60; // log out after 2 hours idle

function current_user(): ?array {
    if (empty($_SESSION['uid'])) return null;
    if (time() - ($_SESSION['seen'] ?? 0) > SESSION_IDLE) { session_unset(); return null; }
    $_SESSION['seen'] = time();
    $q = db()->prepare('SELECT id,username,name FROM users WHERE id=?'); $q->execute([$_SESSION['uid']]);
    return $q->fetch() ?: null;
}
function require_login(): array {
    $u = current_user();
    if (!$u) redirect('login.php');
    return $u;
}
function require_post_csrf(): void {
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && !csrf_ok()) { flash('Your session expired. Please try again.', 'err'); redirect($_SERVER['REQUEST_URI']); }
}
function img(?string $rel): string { return $rel ? '../' . $rel : ''; }   // admin pages live one folder down

function admin_head(string $title, string $active): void {
    $u = current_user();
    $unread = (int)db()->query('SELECT COUNT(*) FROM enquiries WHERE is_read=0')->fetchColumn();
    $menu = [
        'index.php' => ['Dashboard', '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'],
        'players.php' => ['Players', '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>'],
        'team.php' => ['Team', '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7"/><circle cx="17" cy="7" r="3"/><path d="M17 13c3 0 5 2 5 6"/>'],
        'services.php' => ['Services', '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'],
        'gallery.php' => ['Gallery', '<rect x="3" y="4" width="18" height="16"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'],
        'enquiries.php' => ['Enquiries', '<rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/>'],
        'settings.php' => ['Site settings', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'],
        'account.php' => ['My account', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>'],
    ];
    ?><!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title><?= e($title) ?> · TS Sports Admin</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="admin.css?v=<?= filemtime(__DIR__ . '/admin.css') ?>">
</head><body>
<div class="shell">
  <aside class="side" id="side">
    <a class="logo" href="index.php"><span><img src="../<?= e(setting('logo') ?: 'assets/img/logo-crest.png') ?>" alt="TS Sports Agency" style="height:34px;width:auto"><small>Admin panel</small></span></a>
    <nav><?php foreach ($menu as $h => [$label, $path]): ?>
      <a href="<?= $h ?>"<?= $active === $h ? ' class="on"' : '' ?>><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><?= $path ?></svg><?= $label ?><?php if ($h === 'enquiries.php' && $unread): ?><b class="pill"><?= $unread ?></b><?php endif; ?></a>
    <?php endforeach; ?></nav>
    <a class="btn side-btn" href="players.php?new=1">+ Add new player</a>
  </aside>
  <div class="main">
    <header class="bar">
      <button class="burger" onclick="document.getElementById('side').classList.toggle('open')" aria-label="Menu">☰</button>
      <h1><?= e($title) ?></h1>
      <div class="bar-r">
        <a href="../index.php" target="_blank" rel="noopener" class="ghost">View website ↗</a>
        <span class="who"><?= e($u['name'] ?: $u['username']) ?></span>
        <a href="logout.php" class="ghost">Log out</a>
      </div>
    </header>
    <div class="content">
    <?php if (setting('default_password') === '1'): ?><div class="note warn">You are still using the default password. <a href="account.php">Change it now</a> before the site goes live.</div><?php endif; ?>
    <?php if ($f = flash()): ?><div class="note <?= e($f[0]) ?>"><?= e($f[1]) ?></div><?php endif;
}
function admin_foot(): void { ?>
    </div>
  </div>
</div>
<script>
document.querySelectorAll('form[data-confirm]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
document.querySelectorAll('input[type=file][data-preview]').forEach(i => i.addEventListener('change', () => {
  const t = document.getElementById(i.dataset.preview); if (!t || !i.files[0]) return;
  t.src = URL.createObjectURL(i.files[0]); t.hidden = false;
}));
</script>
</body></html>
<?php }
