<?php
require __DIR__ . '/_init.php';
require_login();
require_post_csrf();
$db = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['id'] ?? 0);
    if (isset($_POST['delete'])) { $db->prepare('DELETE FROM services WHERE id=?')->execute([$id]); flash('Service removed.'); redirect('services.php'); }
    $title = trim($_POST['title'] ?? '');
    if ($title === '') { flash('Enter a service name.', 'err'); redirect('services.php'); }
    $icon = in_array($_POST['icon'] ?? '', ICON_KEYS, true) ? $_POST['icon'] : 'pen';
    $vals = [$title, trim($_POST['description'] ?? ''), $icon, (int)($_POST['sort'] ?? 0), isset($_POST['visible']) ? 1 : 0];
    if ($id) $db->prepare('UPDATE services SET title=?,description=?,icon=?,sort=?,visible=? WHERE id=?')->execute([...$vals, $id]);
    else $db->prepare('INSERT INTO services(title,description,icon,sort,visible) VALUES(?,?,?,?,?)')->execute($vals);
    flash("$title saved."); redirect('services.php');
}
$rows = $db->query('SELECT * FROM services ORDER BY sort,id')->fetchAll();
$rows[] = ['id' => 0, 'title' => '', 'description' => '', 'icon' => 'pen', 'sort' => count($rows) + 1, 'visible' => 1];
admin_head('Services', 'services.php'); ?>
<p class="muted lead">Shown on the Services page and in the scrolling strip on the home page. The last row adds a new service.</p>
<section class="box">
<?php foreach ($rows as $s): ?>
  <form class="svc-row" method="post">
    <?= csrf_field() ?><input type="hidden" name="id" value="<?= $s['id'] ?>">
    <span class="svc-ico"><?= icon($s['icon'], 'i') ?></span>
    <div class="svc-fields">
      <input name="title" value="<?= e($s['title']) ?>" placeholder="<?= $s['id'] ? '' : 'New service name' ?>" <?= $s['id'] ? 'required' : '' ?> aria-label="Service name">
      <textarea name="description" rows="2" aria-label="Description" placeholder="Short description"><?= e($s['description']) ?></textarea>
    </div>
    <div class="svc-meta">
      <label>Icon<select name="icon"><?php foreach (ICON_KEYS as $k): ?><option<?= $s['icon'] === $k ? ' selected' : '' ?>><?= $k ?></option><?php endforeach; ?></select></label>
      <label>Order<input type="number" name="sort" value="<?= (int)$s['sort'] ?>"></label>
      <label class="check"><input type="checkbox" name="visible" <?= $s['visible'] ? 'checked' : '' ?>> Visible</label>
    </div>
    <div class="actions col"><button class="btn sm"><?= $s['id'] ? 'Save' : 'Add' ?></button>
      <?php if ($s['id']): ?><button class="ghost danger-text" name="delete" formnovalidate onclick="return confirm('Remove this service?')">Remove</button><?php endif; ?></div>
  </form>
<?php endforeach; ?>
</section>
<?php admin_foot();
