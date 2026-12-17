<?php
require __DIR__ . '/bootstrap.php';

function page_hero(string $img, string $crumb, string $h1, string $lede, string $pos = 'center'): void { ?>
<section class="page-hero">
  <img class="bg" src="<?= e($img) ?>" alt="" style="object-position:<?= e($pos) ?>">
  <?= malawi_sun('mw-sun page-sun') ?>
  <div class="wrap">
    <div class="crumbs"><a href="index.php">Home</a> / <?= e($crumb) ?></div>
    <h1><?= $h1 ?></h1>
    <p class="lede"><?= e($lede) ?></p>
  </div>
</section>
<?php }

function cta_band(string $img, string $kicker, string $h, string $p, string $btns): void { ?>
<section class="cta-band">
  <img class="bg" src="<?= e($img) ?>" alt="">
  <?= malawi_sun('mw-sun band-sun') ?>
  <div class="wrap">
    <?php if ($kicker): ?><div class="kicker"><?= e($kicker) ?></div><?php endif; ?>
    <h2><?= e($h) ?></h2>
    <p><?= e($p) ?></p>
    <div class="btns"><?= $btns ?></div>
  </div>
</section>
<?php }

function player_card(array $p): void {
    $sub = trim(implode(' · ', array_filter([$p['position'], $p['club']]))) ?: 'TS Sports Agency'; ?>
  <a class="card" href="player.php?p=<?= e($p['slug']) ?>" data-name="<?= e(mb_strtolower($p['name'])) ?>" data-pos="<?= e($p['position'] ?? '') ?>">
    <?php if ($p['featured']): ?><span class="tag">Featured</span><?php endif; ?>
    <div class="photo"><span class="initials"><?= e(initials($p['name'])) ?></span>
      <?php if ($p['photo']): ?><img src="<?= e($p['photo']) ?>" alt="<?= e($p['name']) ?>" loading="lazy"><?php endif; ?></div>
    <div class="meta"><h3><?= e($p['name']) ?></h3><span><?php if (stripos((string)$p['nationality'], 'malawi') !== false) echo malawi_flag('mw-flag card-flag'); ?><?= e($sub) ?></span></div>
  </a>
<?php }
