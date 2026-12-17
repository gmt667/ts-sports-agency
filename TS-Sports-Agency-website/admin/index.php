<?php
require __DIR__ . '/_init.php';
require_login();
$db = db();
$c = fn($sql) => (int)$db->query($sql)->fetchColumn();
$stats = [
  ['Players', $c('SELECT COUNT(*) FROM players'), $c('SELECT COUNT(*) FROM players WHERE COALESCE(photo,\'\')=\'\'') . ' without a photo', 'players.php'],
  ['New enquiries', $c('SELECT COUNT(*) FROM enquiries WHERE is_read=0'), $c('SELECT COUNT(*) FROM enquiries') . ' in total', 'enquiries.php'],
  ['Gallery photos', $c('SELECT COUNT(*) FROM gallery'), 'Shown on the Gallery page', 'gallery.php'],
  ['Team members', $c('SELECT COUNT(*) FROM team'), $c('SELECT COUNT(*) FROM services') . ' services listed', 'team.php'],
];
$recent = $db->query('SELECT * FROM enquiries ORDER BY id DESC LIMIT 6')->fetchAll();
$players = $db->query('SELECT * FROM players ORDER BY id DESC LIMIT 6')->fetchAll();
admin_head('Dashboard', 'index.php');
?>
<div class="stat-grid">
  <?php foreach ($stats as [$label, $n, $sub, $href]): ?>
    <a class="stat" href="<?= $href ?>"><b><?= $n ?></b><span><?= e($label) ?></span><small><?= e($sub) ?></small></a>
  <?php endforeach; ?>
</div>

<div class="two-col">
  <section class="box">
    <div class="box-head"><h2>Latest enquiries</h2><a href="enquiries.php">View all</a></div>
    <?php if (!$recent): ?><p class="muted pad">No enquiries yet. Messages sent from the Contact page appear here.</p>
    <?php else: ?><table class="tbl"><thead><tr><th>From</th><th>Type</th><th>Received</th></tr></thead><tbody>
      <?php foreach ($recent as $r): ?><tr class="<?= $r['is_read'] ? '' : 'unread' ?>">
        <td><a href="enquiries.php?view=<?= $r['id'] ?>"><?= e($r['name']) ?></a></td><td><?= e($r['type']) ?></td><td><?= e(date('j M, H:i', strtotime($r['created_at'] . ' UTC'))) ?></td></tr>
      <?php endforeach; ?></tbody></table><?php endif; ?>
  </section>
  <section class="box">
    <div class="box-head"><h2>Recently added players</h2><a href="players.php">Manage</a></div>
    <table class="tbl"><tbody>
      <?php foreach ($players as $p): ?><tr>
        <td class="who-cell"><span class="avatar"><?php if ($p['photo']): ?><img src="<?= e(img($p['photo'])) ?>" alt=""><?php else: ?><?= e(initials($p['name'])) ?><?php endif; ?></span><a href="players.php?edit=<?= $p['id'] ?>"><?= e($p['name']) ?></a></td>
        <td><?= e($p['position'] ?: '—') ?></td><td><?= e($p['club'] ?: '—') ?></td></tr>
      <?php endforeach; ?></tbody></table>
  </section>
</div>

<section class="box">
  <div class="box-head"><h2>Quick actions</h2></div>
  <div class="quick">
    <a href="players.php?new=1">Add a player</a><a href="gallery.php">Upload gallery photos</a>
    <a href="settings.php">Edit contact details</a><a href="settings.php#images">Change page photos and logo</a>
  </div>
</section>
<?php admin_foot();
