<?php
require __DIR__ . '/_init.php';
require_login();
require_post_csrf();
$db = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['id'] ?? 0);
    if (isset($_POST['delete'])) {
        $q = $db->prepare('SELECT photo FROM players WHERE id=?'); $q->execute([$id]);
        delete_upload($q->fetchColumn() ?: null);
        $db->prepare('DELETE FROM players WHERE id=?')->execute([$id]);
        flash('Player deleted.'); redirect('players.php');
    }
    if (isset($_POST['toggle'])) {
        $db->prepare('UPDATE players SET visible=1-visible WHERE id=?')->execute([$id]);
        redirect('players.php');
    }
    $f = fn($k) => trim((string)($_POST[$k] ?? ''));
    $name = $f('name');
    if ($name === '') { flash('Enter the player’s name.', 'err'); redirect($id ? "players.php?edit=$id" : 'players.php?new=1'); }
    $by = (int)$f('birth_year'); $by = ($by > 1950 && $by <= (int)date('Y')) ? $by : null;
    $data = [
        'name' => $name, 'position' => in_array($f('position'), POSITIONS, true) ? $f('position') : null,
        'club' => $f('club') ?: null, 'nationality' => $f('nationality') ?: 'Malawi', 'birth_year' => $by,
        'foot' => in_array($f('foot'), ['Left', 'Right', 'Both'], true) ? $f('foot') : null,
        'bio' => $f('bio') ?: null, 'video_url' => filter_var($f('video_url'), FILTER_VALIDATE_URL) ?: null,
        'featured' => isset($_POST['featured']) ? 1 : 0, 'visible' => isset($_POST['visible']) ? 1 : 0, 'sort' => (int)$f('sort'),
    ];
    [$photo, $err] = upload_image($_FILES['photo'] ?? [], 'players', 1200);
    if ($err) { flash($err, 'err'); redirect($id ? "players.php?edit=$id" : 'players.php?new=1'); }
    $old = null;
    if ($id) { $q = $db->prepare('SELECT photo FROM players WHERE id=?'); $q->execute([$id]); $old = $q->fetchColumn() ?: null; }
    if ($photo) { $data['photo'] = $photo; delete_upload($old); }
    elseif (isset($_POST['remove_photo'])) { $data['photo'] = null; delete_upload($old); }
    $data['slug'] = unique_slug($db, $name, $id ?: null);
    if ($id) {
        $set = implode(',', array_map(fn($k) => "$k=:$k", array_keys($data)));
        $db->prepare("UPDATE players SET $set WHERE id=:id")->execute($data + ['id' => $id]);
        flash("$name saved.");
    } else {
        $cols = implode(',', array_keys($data)); $vals = ':' . implode(',:', array_keys($data));
        $db->prepare("INSERT INTO players($cols) VALUES($vals)")->execute($data);
        flash("$name added.");
    }
    redirect('players.php');
}

$edit = null;
if (isset($_GET['edit'])) { $q = $db->prepare('SELECT * FROM players WHERE id=?'); $q->execute([(int)$_GET['edit']]); $edit = $q->fetch() ?: null; }
if (isset($_GET['new'])) $edit = ['id' => 0, 'name' => '', 'position' => '', 'club' => '', 'nationality' => 'Malawi', 'birth_year' => '', 'foot' => '', 'bio' => '', 'video_url' => '', 'featured' => 0, 'visible' => 1, 'sort' => 0, 'photo' => ''];

if ($edit) {
    admin_head($edit['id'] ? 'Edit player' : 'Add player', 'players.php'); ?>
    <a class="back" href="players.php">← All players</a>
    <form class="box form-grid" method="post" enctype="multipart/form-data">
      <?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$edit['id'] ?>">
      <div class="photo-col">
        <div class="photo-drop tall">
          <img id="pv" src="<?= e(img($edit['photo'])) ?>" alt="" <?= $edit['photo'] ? '' : 'hidden' ?>>
          <?php if (!$edit['photo']): ?><span class="ph-init"><?= e($edit['name'] ? initials($edit['name']) : '+') ?></span><?php endif; ?>
        </div>
        <label class="file">Upload photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" data-preview="pv"></label>
        <p class="hint">Portrait photos work best. JPG, PNG or WebP, up to 8 MB.</p>
        <?php if ($edit['photo']): ?><label class="check"><input type="checkbox" name="remove_photo"> Remove current photo</label><?php endif; ?>
      </div>
      <div class="fields">
        <label class="full">Full name *<input name="name" required value="<?= e($edit['name']) ?>"></label>
        <label>Position<select name="position"><option value="">Not set</option><?php foreach (POSITIONS as $p): ?><option<?= $edit['position'] === $p ? ' selected' : '' ?>><?= $p ?></option><?php endforeach; ?></select></label>
        <label>Current club<input name="club" value="<?= e($edit['club']) ?>" placeholder="e.g. Silver Strikers"></label>
        <label>Nationality<input name="nationality" value="<?= e($edit['nationality']) ?>"></label>
        <label>Year of birth<input name="birth_year" type="number" min="1950" max="<?= date('Y') ?>" value="<?= e((string)$edit['birth_year']) ?>"></label>
        <label>Preferred foot<select name="foot"><option value="">Not set</option><?php foreach (['Right', 'Left', 'Both'] as $ft): ?><option<?= $edit['foot'] === $ft ? ' selected' : '' ?>><?= $ft ?></option><?php endforeach; ?></select></label>
        <label>Display order<input name="sort" type="number" value="<?= (int)$edit['sort'] ?>"><span class="hint">Lower numbers show first.</span></label>
        <label class="full">Highlights video link<input name="video_url" type="url" value="<?= e($edit['video_url']) ?>" placeholder="YouTube link plays on the profile; other links show a button"></label>
        <label class="full">Profile / bio<textarea name="bio" rows="6" placeholder="Playing style, achievements, career history…"><?= e($edit['bio']) ?></textarea></label>
        <div class="full checks">
          <label class="check"><input type="checkbox" name="visible" <?= $edit['visible'] ? 'checked' : '' ?>> Show on website</label>
          <label class="check"><input type="checkbox" name="featured" <?= $edit['featured'] ? 'checked' : '' ?>> Featured on the home page</label>
        </div>
        <div class="full actions"><button class="btn">Save player</button><a class="ghost" href="players.php">Cancel</a></div>
      </div>
    </form>
    <?php if ($edit['id']): ?>
    <form method="post" data-confirm="Delete <?= e($edit['name']) ?>? This can’t be undone." class="danger-zone">
      <?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$edit['id'] ?>"><button name="delete" class="btn danger">Delete player</button>
    </form>
    <?php endif;
    admin_foot(); exit;
}

$search = trim($_GET['q'] ?? '');
$q = $db->prepare('SELECT * FROM players WHERE name LIKE ? ORDER BY sort, name'); $q->execute(['%' . $search . '%']);
$rows = $q->fetchAll();
admin_head('Players', 'players.php'); ?>
<div class="toolbar">
  <form class="search"><input name="q" value="<?= e($search) ?>" placeholder="Search players"><button class="ghost">Search</button></form>
  <a class="btn" href="players.php?new=1">+ Add player</a>
</div>
<section class="box">
  <table class="tbl">
    <thead><tr><th>Name</th><th>Position</th><th>Club</th><th>Age</th><th>Status</th><th></th></tr></thead>
    <tbody>
    <?php foreach ($rows as $p): ?>
      <tr>
        <td class="who-cell"><span class="avatar"><?php if ($p['photo']): ?><img src="<?= e(img($p['photo'])) ?>" alt=""><?php else: ?><?= e(initials($p['name'])) ?><?php endif; ?></span>
          <a href="?edit=<?= $p['id'] ?>"><?= e($p['name']) ?></a><?php if ($p['featured']): ?> <span class="badge">Featured</span><?php endif; ?></td>
        <td><?= e($p['position'] ?: '—') ?></td><td><?= e($p['club'] ?: '—') ?></td>
        <td><?= $p['birth_year'] ? date('Y') - $p['birth_year'] : '—' ?></td>
        <td><form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= $p['id'] ?>"><button name="toggle" class="status <?= $p['visible'] ? 'on' : 'off' ?>" title="Click to <?= $p['visible'] ? 'hide' : 'show' ?>"><?= $p['visible'] ? 'Visible' : 'Hidden' ?></button></form></td>
        <td class="right"><a class="ghost" href="?edit=<?= $p['id'] ?>">Edit</a> <a class="ghost" href="../player.php?p=<?= e($p['slug']) ?>" target="_blank">View</a></td>
      </tr>
    <?php endforeach; if (!$rows): ?><tr><td colspan="6" class="muted pad">No players found.</td></tr><?php endif; ?>
    </tbody>
  </table>
</section>
<?php admin_foot();
