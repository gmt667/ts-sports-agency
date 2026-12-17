<?php
require __DIR__ . '/_init.php';
require_login();
require_post_csrf();
$db = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['upload'])) {
        $files = $_FILES['photos'] ?? null; $ok = 0; $errs = [];
        $caption = trim($_POST['caption'] ?? '');
        if ($files && is_array($files['name'])) {
            foreach ($files['name'] as $i => $_) {
                $one = ['name' => $files['name'][$i], 'type' => $files['type'][$i], 'tmp_name' => $files['tmp_name'][$i], 'error' => $files['error'][$i], 'size' => $files['size'][$i]];
                [$path, $err] = upload_image($one, 'gallery', 1800);
                if ($path) { $db->prepare('INSERT INTO gallery(image,caption) VALUES(?,?)')->execute([$path, $caption ?: null]); $ok++; }
                elseif ($err) $errs[] = $files['name'][$i] . ': ' . $err;
            }
        }
        flash($ok ? "$ok photo" . ($ok > 1 ? 's' : '') . ' uploaded.' . ($errs ? ' Skipped: ' . implode('; ', $errs) : '') : ($errs ? implode('; ', $errs) : 'Choose at least one photo.'), $ok ? 'ok' : 'err');
    } else {
        $id = (int)($_POST['id'] ?? 0);
        if (isset($_POST['delete'])) {
            $q = $db->prepare('SELECT image FROM gallery WHERE id=?'); $q->execute([$id]); delete_upload($q->fetchColumn() ?: null);
            $db->prepare('DELETE FROM gallery WHERE id=?')->execute([$id]); flash('Photo deleted.');
        } else {
            $db->prepare('UPDATE gallery SET caption=?, sort=? WHERE id=?')->execute([trim($_POST['caption'] ?? '') ?: null, (int)($_POST['sort'] ?? 0), $id]);
            flash('Photo updated.');
        }
    }
    redirect('gallery.php');
}
$rows = $db->query('SELECT * FROM gallery ORDER BY sort, id DESC')->fetchAll();
admin_head('Gallery', 'gallery.php'); ?>
<form class="box upload" method="post" enctype="multipart/form-data">
  <?= csrf_field() ?>
  <h2>Upload photos</h2>
  <p class="muted">Save photos from the agency’s Facebook page to your phone or computer, then upload them here. You can select several at once.</p>
  <div class="upload-row">
    <label class="file big">Choose photos<input type="file" name="photos[]" accept="image/jpeg,image/png,image/webp" multiple required></label>
    <input name="caption" placeholder="Caption for these photos (optional)">
    <button class="btn" name="upload" value="1">Upload</button>
  </div>
</form>
<?php if (!$rows): ?><div class="box"><p class="muted pad">No photos yet. Uploaded photos appear on the website’s Gallery page.</p></div>
<?php else: ?>
<div class="thumbs">
  <?php foreach ($rows as $g): ?>
  <form class="thumb" method="post">
    <?= csrf_field() ?><input type="hidden" name="id" value="<?= $g['id'] ?>">
    <img src="<?= e(img($g['image'])) ?>" alt="" loading="lazy">
    <input name="caption" value="<?= e($g['caption']) ?>" placeholder="Caption">
    <div class="row2"><input type="number" name="sort" value="<?= (int)$g['sort'] ?>" title="Order" aria-label="Order"><button class="btn sm">Save</button>
      <button class="ghost danger-text" name="delete" onclick="return confirm('Delete this photo?')">Delete</button></div>
  </form>
  <?php endforeach; ?>
</div>
<?php endif;
admin_foot();
