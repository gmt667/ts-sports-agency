<?php
require __DIR__ . '/inc/public.php';
$page = 'gallery.php';
$title = 'Gallery | ' . setting('site_name');
$desc = 'Photos from ' . setting('site_name') . ': matches, trials, signings and events.';
$photos = db()->query('SELECT * FROM gallery ORDER BY sort, id DESC')->fetchAll();
require __DIR__ . '/inc/header.php';
page_hero(setting('hero_about'), 'Gallery', 'Gallery', 'Matches, trials, signings and moments from the agency and our players.', 'center 30%');
?>
<section>
  <div class="wrap">
    <?php if ($photos): ?>
      <div class="gallery">
        <?php foreach ($photos as $g): ?>
          <a href="<?= e($g['image']) ?>" data-caption="<?= e($g['caption']) ?>"><img src="<?= e($g['image']) ?>" alt="<?= e($g['caption'] ?: 'TS Sports Agency photo') ?>" loading="lazy"><?php if ($g['caption']): ?><span><?= e($g['caption']) ?></span><?php endif; ?></a>
        <?php endforeach; ?>
      </div>
      <dialog id="lightbox" aria-label="Photo viewer">
        <button class="lb-btn lb-close" aria-label="Close">×</button>
        <button class="lb-btn lb-prev" aria-label="Previous photo">‹</button>
        <button class="lb-btn lb-next" aria-label="Next photo">›</button>
        <figure style="margin:0"><img src="" alt=""><figcaption></figcaption></figure>
      </dialog>
    <?php else: ?>
      <div class="empty-state"><h3>Photos coming soon</h3><p style="margin-top:12px">Follow us on Facebook for the latest from our players.</p>
        <?php if (setting('facebook')): ?><a class="btn line" style="margin-top:18px" href="<?= e(setting('facebook')) ?>" target="_blank" rel="noopener">Visit our Facebook</a><?php endif; ?></div>
    <?php endif; ?>
  </div>
</section>
<?php require __DIR__ . '/inc/footer.php';
