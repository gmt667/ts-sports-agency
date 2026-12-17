<?php
require __DIR__ . '/inc/public.php';
$q = db()->prepare('SELECT * FROM players WHERE slug=? AND visible=1');
$q->execute([$_GET['p'] ?? '']);
$p = $q->fetch();
if (!$p) { http_response_code(404); redirect('players.php'); }
$page = 'players.php';
$title = $p['name'] . ' | ' . setting('site_name');
$desc = $p['name'] . ($p['position'] ? ', ' . $p['position'] : '') . ' — represented by ' . setting('site_name') . '.';
if ($p['photo']) $ogImage = $p['photo'];
$facts = array_filter([
  'Position' => $p['position'], 'Club' => $p['club'], 'Nationality' => $p['nationality'],
  'Age' => $p['birth_year'] ? (string)(date('Y') - (int)$p['birth_year']) : null, 'Preferred foot' => $p['foot'],
]);
$video = youtube_embed($p['video_url']);
$more = db()->prepare('SELECT * FROM players WHERE visible=1 AND id<>? ORDER BY RANDOM() LIMIT 4');
$more->execute([$p['id']]);
require __DIR__ . '/inc/header.php';
?>
<section style="padding-top:80px">
  <div class="wrap">
    <a class="back" href="players.php">← All <?= e(people(true, true)) ?></a>
    <div class="profile">
      <div class="shot"><span class="initials"><?= e(initials($p['name'])) ?></span>
        <?php if ($p['photo']): ?><img src="<?= e($p['photo']) ?>" alt="<?= e($p['name']) ?>"><?php endif; ?></div>
      <div>
        <div class="kicker">Represented by TS Sports Agency</div>
        <h1><?= e($p['name']) ?></h1>
        <?php if ($facts): ?><dl class="facts"><?php foreach ($facts as $k => $v): ?><div><dt><?= e($k) ?></dt><dd><?php if ($k === 'Nationality' && stripos($v, 'malawi') !== false) echo malawi_flag('mw-flag dd-flag'); ?><?= e($v) ?></dd></div><?php endforeach; ?></dl><?php endif; ?>
        <?php if ($p['bio']): ?><div class="lede"><?= nl2p($p['bio']) ?></div><?php endif; ?>
        <div class="btns" style="margin-top:28px">
          <a class="btn" href="contact.php?type=club&amp;player=<?= urlencode($p['name']) ?>">Enquire about <?= e(explode(' ', $p['name'])[0]) ?></a>
          <?php if ($p['video_url'] && !$video): ?><a class="btn line" href="<?= e($p['video_url']) ?>" target="_blank" rel="noopener">Watch highlights</a><?php endif; ?>
        </div>
        <?php if ($video): ?><div class="video"><iframe src="<?= e($video) ?>" title="<?= e($p['name']) ?> highlights" allowfullscreen loading="lazy"></iframe></div><?php endif; ?>
      </div>
    </div>
  </div>
</section>
<?php if ($rows = $more->fetchAll()): ?>
<section style="padding-top:0">
  <div class="wrap">
    <div class="section-head"><div><div class="kicker">More <?= e(people(true, true)) ?></div><h2>Also represented</h2></div></div>
    <div class="featured"><?php foreach ($rows as $r) player_card($r); ?></div>
  </div>
</section>
<?php endif;
require __DIR__ . '/inc/footer.php';
