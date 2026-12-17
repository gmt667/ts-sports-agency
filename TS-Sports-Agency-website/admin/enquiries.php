<?php
require __DIR__ . '/_init.php';
require_login();
require_post_csrf();
$db = db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = (int)($_POST['id'] ?? 0);
    if (isset($_POST['delete'])) { $db->prepare('DELETE FROM enquiries WHERE id=?')->execute([$id]); flash('Enquiry deleted.'); redirect('enquiries.php'); }
    if (isset($_POST['unread'])) { $db->prepare('UPDATE enquiries SET is_read=0 WHERE id=?')->execute([$id]); redirect('enquiries.php'); }
    if (isset($_POST['all_read'])) { $db->exec('UPDATE enquiries SET is_read=1'); flash('All enquiries marked as read.'); redirect('enquiries.php'); }
}

if (isset($_GET['view'])) {
    $q = $db->prepare('SELECT * FROM enquiries WHERE id=?'); $q->execute([(int)$_GET['view']]); $r = $q->fetch();
    if (!$r) redirect('enquiries.php');
    $db->prepare('UPDATE enquiries SET is_read=1 WHERE id=?')->execute([$r['id']]);
    admin_head('Enquiry from ' . $r['name'], 'enquiries.php'); ?>
    <a class="back" href="enquiries.php">← All enquiries</a>
    <section class="box message">
      <dl class="meta">
        <div><dt>Name</dt><dd><?= e($r['name']) ?></dd></div>
        <div><dt>Type</dt><dd><?= e($r['type']) ?></dd></div>
        <div><dt>Phone</dt><dd><?= $r['phone'] ? '<a href="' . e(tel($r['phone'])) . '">' . e($r['phone']) . '</a>' : '—' ?></dd></div>
        <div><dt>Email</dt><dd><?= $r['email'] ? '<a href="mailto:' . e($r['email']) . '">' . e($r['email']) . '</a>' : '—' ?></dd></div>
        <div><dt>Received</dt><dd><?= e(date('j M Y, H:i', strtotime($r['created_at'] . ' UTC'))) ?></dd></div>
      </dl>
      <div class="body"><?= nl2br(e($r['message'])) ?></div>
      <div class="actions">
        <?php if ($r['email']): ?><a class="btn" href="mailto:<?= e($r['email']) ?>?subject=<?= rawurlencode('Re: your enquiry to TS Sports Agency') ?>">Reply by email</a><?php endif; ?>
        <?php if ($r['phone']): ?><a class="btn" href="<?= e(wa($r['phone'])) ?>" target="_blank" rel="noopener">Reply on WhatsApp</a><?php endif; ?>
        <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="ghost" name="unread">Mark as unread</button></form>
        <form method="post" class="inline" data-confirm="Delete this enquiry?"><?= csrf_field() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="ghost danger-text" name="delete">Delete</button></form>
      </div>
    </section>
    <?php admin_foot(); exit;
}

$rows = $db->query('SELECT * FROM enquiries ORDER BY id DESC')->fetchAll();
admin_head('Enquiries', 'enquiries.php'); ?>
<div class="toolbar"><p class="muted">Messages sent from the website’s Contact page. Unread messages are highlighted.</p>
  <?php if ($rows): ?><form method="post"><?= csrf_field() ?><button class="ghost" name="all_read">Mark all as read</button></form><?php endif; ?></div>
<section class="box">
  <table class="tbl">
    <thead><tr><th>From</th><th>Type</th><th>Contact</th><th>Message</th><th>Received</th></tr></thead>
    <tbody>
    <?php foreach ($rows as $r): ?>
      <tr class="<?= $r['is_read'] ? '' : 'unread' ?>">
        <td><a href="?view=<?= $r['id'] ?>"><?= e($r['name']) ?></a></td><td><?= e($r['type']) ?></td>
        <td><?= e($r['phone'] ?: $r['email']) ?></td>
        <td class="clip"><?= e(mb_strimwidth($r['message'], 0, 70, '…')) ?></td>
        <td><?= e(date('j M, H:i', strtotime($r['created_at'] . ' UTC'))) ?></td>
      </tr>
    <?php endforeach; if (!$rows): ?><tr><td colspan="5" class="muted pad">No enquiries yet.</td></tr><?php endif; ?>
    </tbody>
  </table>
</section>
<?php admin_foot();
