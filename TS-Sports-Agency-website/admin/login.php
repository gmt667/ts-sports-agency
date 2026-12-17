<?php
require __DIR__ . '/_init.php';
if (current_user()) redirect('index.php');

const MAX_TRIES = 5, LOCK_SECONDS = 900;
$ip = client_ip(); $error = '';
$db = db();
$row = $db->prepare('SELECT attempts,last_at FROM login_attempts WHERE ip=?'); $row->execute([$ip]);
$att = $row->fetch() ?: ['attempts' => 0, 'last_at' => 0];
if (time() - $att['last_at'] > LOCK_SECONDS) $att['attempts'] = 0;
$locked = $att['attempts'] >= MAX_TRIES;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$locked) {
    if (!csrf_ok()) $error = 'Your session expired. Please try again.';
    else {
        $q = $db->prepare('SELECT * FROM users WHERE username=?'); $q->execute([trim($_POST['username'] ?? '')]);
        $u = $q->fetch();
        if ($u && password_verify($_POST['password'] ?? '', $u['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['uid'] = $u['id']; $_SESSION['seen'] = time();
            $db->prepare('DELETE FROM login_attempts WHERE ip=?')->execute([$ip]);
            $db->prepare('UPDATE users SET last_login=CURRENT_TIMESTAMP WHERE id=?')->execute([$u['id']]);
            redirect('index.php');
        }
        $att['attempts']++;
        $db->prepare('INSERT INTO login_attempts(ip,attempts,last_at) VALUES(?,?,?) ON CONFLICT(ip) DO UPDATE SET attempts=excluded.attempts,last_at=excluded.last_at')
           ->execute([$ip, $att['attempts'], time()]);
        $locked = $att['attempts'] >= MAX_TRIES;
        $error = $locked ? '' : 'Wrong username or password. ' . (MAX_TRIES - $att['attempts']) . ' tries left.';
    }
}
if ($locked) $error = 'Too many failed attempts. Try again in 15 minutes.';
?><!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Admin login · TS Sports Agency</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="admin.css?v=<?= filemtime(__DIR__ . '/admin.css') ?>">
</head><body class="login-page">
  <div class="login-art" style="background-image:url('../<?= e(setting('hero_home')) ?>')">
    <div><img src="../<?= e(setting('logo') ?: 'assets/img/logo-crest.png') ?>" alt="TS Sports Agency"><p>Website administration</p></div>
  </div>
  <main class="login-box">
    <form method="post" autocomplete="on">
      <h1>Sign in</h1>
      <p class="muted">Manage players, team, gallery and enquiries.</p>
      <?php if ($error): ?><div class="note err" role="alert"><?= e($error) ?></div><?php endif; ?>
      <?= csrf_field() ?>
      <label>Username<input name="username" required autofocus autocomplete="username" value="<?= e($_POST['username'] ?? '') ?>" <?= $locked ? 'disabled' : '' ?>></label>
      <label>Password<input name="password" type="password" required autocomplete="current-password" <?= $locked ? 'disabled' : '' ?>></label>
      <button class="btn wide" <?= $locked ? 'disabled' : '' ?>>Sign in</button>
      <a class="muted small" href="../index.php">← Back to the website</a>
    </form>
  </main>
</body></html>
