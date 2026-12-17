<?php
require __DIR__ . '/inc/public.php';
$page = 'about.php';
$title = 'About | ' . setting('site_name');
$desc = setting('about_intro');
$team = db()->query('SELECT * FROM team WHERE visible=1 ORDER BY sort,id')->fetchAll();
require __DIR__ . '/inc/header.php';
page_hero(setting('hero_about'), 'About', 'Who<br>we are', setting('about_intro'), '60% 30%');
?>
<section>
  <div class="wrap split">
    <div>
      <div class="kicker">Our story</div>
      <h2>Built for Malawian players</h2>
      <div class="lede" style="margin-top:26px"><?= nl2p(setting('about_story')) ?></div>
    </div>
    <div class="fifa-box">
      <div class="seal"><span><b>2023</b>FIFA<br>FFAR</span></div>
      <div><h3><?= e(setting('fifa_title')) ?></h3><p style="color:var(--muted);margin-top:12px"><?= e(setting('fifa_text')) ?></p></div>
    </div>
  </div>
</section>

<section style="padding-top:0">
  <div class="wrap">
    <div class="kicker">Our approach</div>
    <h2 style="margin-bottom:50px">Three things we never compromise</h2>
    <div class="principles">
      <?php foreach (pairs('principles') as [$t, $d]): ?><div><h3><?= e($t) ?></h3><p><?= e($d) ?></p></div><?php endforeach; ?>
    </div>
  </div>
</section>

<?php if ($team): ?>
<section style="padding-top:0">
  <div class="wrap">
    <div class="section-head"><div><div class="kicker">Leadership</div><h2>Meet the team</h2></div></div>
    <div class="team">
      <?php foreach ($team as $t): ?>
      <article class="person">
        <div class="photo"><span class="initials"><?= e(initials($t['name'])) ?></span>
          <?php if ($t['photo']): ?><img src="<?= e($t['photo']) ?>" alt="<?= e($t['name']) ?>"><?php endif; ?></div>
        <span class="role"><?= e($t['role']) ?></span><h3><?= e($t['name']) ?></h3><p><?= e($t['bio']) ?></p>
        <?php $links = array_filter(['x' => $t['x_url'] ?? '', 'facebook' => $t['facebook_url'] ?? '', 'instagram' => $t['instagram_url'] ?? '']);
        if ($links || ($t['x_name'] ?? '')): ?>
        <div class="person-soc">
          <?php foreach ($links as $k => $u): ?><a class="soc soc-<?= $k ?>" href="<?= e($u) ?>" target="_blank" rel="noopener" title="<?= e($t['name'] . ' on ' . SOCIAL_NAMES[$k]) ?>" aria-label="<?= e($t['name'] . ' on ' . SOCIAL_NAMES[$k]) ?>"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><?= SOCIAL_ICONS[$k] ?></svg></a><?php endforeach; ?>
          <?php if ($t['x_name'] ?? ''): ?><?php if ($t['x_url'] ?? ''): ?><a class="x-name" href="<?= e($t['x_url']) ?>" target="_blank" rel="noopener"><?php else: ?><span class="x-name"><?php endif; ?><?php if (!($t['x_url'] ?? '')): ?><span class="soc soc-x mini" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><?= SOCIAL_ICONS['x'] ?></svg></span><?php endif; ?><?= e($t['x_name']) ?> on X<?= ($t['x_url'] ?? '') ? '</a>' : '</span>' ?><?php endif; ?>
        </div>
        <?php endif; ?>
      </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif;
cta_band(setting('hero_home'), '', 'Want us in your corner?', 'Speak directly with one of our licensed agents.', '<a class="btn" href="contact.php">Contact the agency</a>');
require __DIR__ . '/inc/footer.php';
