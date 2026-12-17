<?php
require __DIR__ . '/_init.php';
$me = require_login();
require_post_csrf();
$db = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    if ($action === 'profile') {
        $username = trim($_POST['username'] ?? ''); $name = trim($_POST['name'] ?? '');
        if (!preg_match('/^[A-Za-z0-9._-]{3,40}$/', $username)) { flash('Username must be 3–40 letters, numbers, dots, dashes or underscores.', 'err'); redirect('account.php'); }
        $q = $db->prepare('SELECT id FROM users WHERE username=? AND id<>?'); $q->execute([$username, $me['id']]);
        if ($q->fetch()) { flash('That username is taken.', 'err'); redirect('account.php'); }
        $db->prepare('UPDATE users SET username=?, name=? WHERE id=?')->execute([$username, $name, $me['id']]);
        flash('Profile updated.');
    }
    if ($action === 'password') {
        $q = $db->prepare('SELECT password_hash FROM users WHERE id=?'); $q->execute([$me['id']]);
        $new = $_POST['new'] ?? '';
        if (!password_verify($_POST['current'] ?? '', $q->fetchColumn())) flash('Your current password is wrong.', 'err');
        elseif (strlen($new) < 10) flash('Use at least 10 characters for the new password.', 'err');
        elseif ($new !== ($_POST['confirm'] ?? '')) flash('The new passwords don’t match.', 'err');
        else {
            $db->prepare('UPDATE users SET password_hash=? WHERE id=?')->execute([password_hash($new, PASSWORD_DEFAULT), $me['id']]);
            save_setting('default_password', '0');
            session_regenerate_id(true);
            flash('Password changed.');
        }
    }
    if ($action === 'add_user') {
        $u = trim($_POST['new_username'] ?? ''); $pw = $_POST['new_password'] ?? '';
        if (!preg_match('/^[A-Za-z0-9._-]{3,40}$/', $u) || strlen($pw) < 10) flash('Give the new admin a valid username and a password of at least 10 characters.', 'err');
        else {
            try { $db->prepare('INSERT INTO users(username,name,password_hash) VALUES(?,?,?)')->execute([$u, trim($_POST['new_name'] ?? ''), password_hash($pw, PASSWORD_DEFAULT)]); flash("Admin $u added."); }
            catch (PDOException) { flash('That username is taken.', 'err'); }
        }
    }
    if ($action === 'delete_user') {
        $id = (int)($_POST['id'] ?? 0);
        if ($id === (int)$me['id']) flash('You can’t delete your own account.', 'err');
        else { $db->prepare('DELETE FROM users WHERE id=?')->execute([$id]); flash('Admin removed.'); }
    }
    redirect('account.php');
}
$users = $db->query('SELECT id,username,name,last_login FROM users ORDER BY id')->fetchAll();
admin_head('My account', 'account.php'); ?>
<div class="two-col">
  <form class="box" method="post"><?= csrf_field() ?><input type="hidden" name="action" value="password">
    <div class="box-head"><h2>Change password</h2></div>
    <div class="fields pad one">
      <label>Current password<input type="password" name="current" required autocomplete="current-password"></label>
      <label>New password<input type="password" name="new" required minlength="10" autocomplete="new-password"><span class="hint">At least 10 characters.</span></label>
      <label>Confirm new password<input type="password" name="confirm" required minlength="10" autocomplete="new-password"></label>
      <div class="actions"><button class="btn">Change password</button></div>
    </div>
  </form>
  <form class="box" method="post"><?= csrf_field() ?><input type="hidden" name="action" value="profile">
    <div class="box-head"><h2>Profile</h2></div>
    <div class="fields pad one">
      <label>Display name<input name="name" value="<?= e($me['name']) ?>"></label>
      <label>Username (used to sign in)<input name="username" required value="<?= e($me['username']) ?>"></label>
      <div class="actions"><button class="btn">Save profile</button></div>
    </div>
  </form>
</div>
<section class="box">
  <div class="box-head"><h2>Admin users</h2></div>
  <table class="tbl"><thead><tr><th>Username</th><th>Name</th><th>Last sign-in</th><th></th></tr></thead><tbody>
  <?php foreach ($users as $u): ?><tr><td><?= e($u['username']) ?></td><td><?= e($u['name']) ?></td>
    <td><?= $u['last_login'] ? e(date('j M Y, H:i', strtotime($u['last_login'] . ' UTC'))) : 'Never' ?></td>
    <td class="right"><?php if ($u['id'] != $me['id']): ?><form method="post" class="inline" data-confirm="Remove <?= e($u['username']) ?>?"><?= csrf_field() ?><input type="hidden" name="action" value="delete_user"><input type="hidden" name="id" value="<?= $u['id'] ?>"><button class="ghost danger-text">Remove</button></form><?php else: ?><span class="muted">You</span><?php endif; ?></td></tr>
  <?php endforeach; ?></tbody></table>
  <form method="post" class="fields pad add-user"><?= csrf_field() ?><input type="hidden" name="action" value="add_user">
    <label>New username<input name="new_username" required></label><label>Name<input name="new_name"></label>
    <label>Password<input type="password" name="new_password" required minlength="10" autocomplete="new-password"></label>
    <div class="actions"><button class="btn">Add admin</button></div>
  </form>
</section>
<?php admin_foot();
