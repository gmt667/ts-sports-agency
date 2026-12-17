<?php
require __DIR__ . '/_init.php';
require_login();
require_post_csrf();
$db = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['id'] ?? 0);
    $old = null;
    if ($id) { $q = $db->prepare('SELECT photo FROM team WHERE id=?'); $q->execute([$id]); $old = $q->fetchColumn() ?: null; }
    if (isset($_POST['delete'])) {
        delete_upload($old); $db->prepare('DELETE FROM team WHERE id=?')->execute([$id]);
        flash('Team member removed.'); redirect('team.php');
    }
    $name = trim($_POST['name'] ?? '');
    if ($name === '') { flash('Enter a name.', 'err'); redirect('team.php'); }
    [$photo, $err] = upload_image($_FILES['photo'] ?? [], 'team', 1200);
    if ($err) { flash($err, 'err'); redirect('team.php'); }
    $data = ['name' => $name, 'role' => trim($_POST['role'] ?? ''), 'bio' => trim($_POST['bio'] ?? ''), 'sort' => (int)($_POST['sort'] ?? 0), 'visible' => isset($_POST['visible']) ? 1 : 0,
             'x_name' => trim($_POST['x_name'] ?? '')];
    foreach (['x_url', 'facebook_url', 'instagram_url'] as $k) {
        $v = trim($_POST[$k] ?? '');
        if ($v !== '' && !preg_match('~^https?://~i', $v)) $v = 'https://' . ltrim($v, '/');
        if ($v !== '' && !filter_var($v, FILTER_VALIDATE_URL)) { flash('That social link isn’t a valid web address.', 'err'); redirect('team.php'); }
        $data[$k] = $v;
    }
    if ($photo) { $data['photo'] = $photo; delete_upload($old); }
    elseif (isset($_POST['remove_photo'])) { $data['photo'] = null; delete_upload($old); }
    if ($id) {
        $set = implode(',', array_map(fn($k) => "$k=:$k", array_keys($data)));
        $db->prepare("UPDATE team SET $set WHERE id=:id")->execute($data + ['id' => $id]);
    } else {
        $db->prepare('INSERT INTO team(' . implode(',', array_keys($data)) . ') VALUES(:' . implode(',:', array_keys($data)) . ')')->execute($data);
    }
    flash("$name saved."); redirect('team.php');
}

$rows = $db->query('SELECT * FROM team ORDER BY sort,id')->fetchAll();
$rows[] = ['id' => 0, 'name' => '', 'role' => '', 'bio' => '', 'photo' => '', 'sort' => count($rows) + 1, 'visible' => 1, 'x_name' => '', 'x_url' => '', 'facebook_url' => '', 'instagram_url' => ''];
admin_head('Team', 'team.php'); ?>
<p class="muted lead">These people appear in “Meet the team” on the About page. The last card adds a new person.</p>
<div class="cards">
<?php foreach ($rows as $t): $pid = 'pv' . $t['id']; ?>
  <form class="box member" method="post" enctype="multipart/form-data">
    <?= csrf_field() ?><input type="hidden" name="id" value="<?= $t['id'] ?>">
    <h3><?= $t['id'] ? e($t['name']) : 'Add a team member' ?></h3>
    <div class="photo-drop">
      <img id="<?= $pid ?>" src="<?= e(img($t['photo'])) ?>" alt="" <?= $t['photo'] ? '' : 'hidden' ?>>
      <?php if (!$t['photo']): ?><span class="ph-init"><?= $t['name'] ? e(initials($t['name'])) : '+' ?></span><?php endif; ?>
    </div>
    <label class="file">Upload photo<input type="file" name="photo" accept="image/*" data-preview="<?= $pid ?>"></label>
    <?php if ($t['photo']): ?><label class="check"><input type="checkbox" name="remove_photo"> Remove photo</label><?php endif; ?>
    <label>Name<input name="name" value="<?= e($t['name']) ?>" <?= $t['id'] ? 'required' : '' ?>></label>
    <label>Role<input name="role" value="<?= e($t['role']) ?>" placeholder="e.g. FIFA-licensed agent"></label>
    <label>Short bio<textarea name="bio" rows="3"><?= e($t['bio']) ?></textarea></label>
    <details class="soc-fields"<?= ($t['x_url'] ?? '') || ($t['x_name'] ?? '') || ($t['facebook_url'] ?? '') || ($t['instagram_url'] ?? '') ? ' open' : '' ?>><summary>Social media (optional)</summary>
      <label>Name on X<input name="x_name" value="<?= e($t['x_name'] ?? '') ?>" placeholder="e.g. King Tau"></label>
      <label>X profile link<input name="x_url" value="<?= e($t['x_url'] ?? '') ?>" placeholder="https://x.com/username"></label>
      <label>Facebook profile link<input name="facebook_url" value="<?= e($t['facebook_url'] ?? '') ?>"></label>
      <label>Instagram profile link<input name="instagram_url" value="<?= e($t['instagram_url'] ?? '') ?>"></label>
    </details>
    <div class="row2"><label>Order<input type="number" name="sort" value="<?= (int)$t['sort'] ?>"></label>
      <label class="check"><input type="checkbox" name="visible" <?= $t['visible'] ? 'checked' : '' ?>> Visible</label></div>
    <div class="actions"><button class="btn"><?= $t['id'] ? 'Save' : 'Add member' ?></button>
      <?php if ($t['id']): ?><button class="ghost danger-text" name="delete" formnovalidate onclick="return confirm('Remove <?= e($t['name']) ?>?')">Remove</button><?php endif; ?></div>
  </form>
<?php endforeach; ?>
</div>
<?php admin_foot();
