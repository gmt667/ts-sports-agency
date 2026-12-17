<?php
require __DIR__ . '/inc/public.php';
$page = 'index.php';
$title = setting('site_name') . ' | FIFA-licensed football agents in Malawi';
$db = db();
$playerCount = (int)$db->query('SELECT COUNT(*) FROM players WHERE visible=1')->fetchColumn();
$agentCount  = (int)$db->query("SELECT COUNT(*) FROM team WHERE visible=1 AND role LIKE '%agent%'")->fetchColumn();
$serviceCount= (int)$db->query('SELECT COUNT(*) FROM services WHERE visible=1')->fetchColumn();
$services    = $db->query('SELECT title FROM services WHERE visible=1 ORDER BY sort,id')->fetchAll(PDO::FETCH_COLUMN);
$leaders     = $db->query("SELECT name, role FROM team WHERE visible=1 ORDER BY sort,id")->fetchAll();
$agentNames  = array_column(array_filter($leaders, fn($t) => stripos($t['role'], 'agent') !== false), 'name');
$scoutNames  = array_column(array_filter($leaders, fn($t) => stripos($t['role'], 'scout') !== false), 'name');
$agentsLine  = setting('agents_line') ?: trim(
    ($agentNames ? 'Led by FIFA-licensed agent' . (count($agentNames) > 1 ? 's ' : ' ') . implode(' and ', $agentNames) : '') .
    ($scoutNames ? ($agentNames ? ', with ' : 'With ') . 'chief scout ' . implode(' and ', $scoutNames) . ' finding talent across the country' : ''), ' .') . '.';
$featured    = $db->query("SELECT * FROM players WHERE visible=1 ORDER BY featured DESC, (COALESCE(photo,'')<>'') DESC, sort, id LIMIT 4")->fetchAll();
require __DIR__ . '/inc/header.php';
?>
<section class="hero">
  <img class="bg" src="<?= e(setting('hero_home')) ?>" alt="">
  <?= malawi_sun('mw-sun hero-sun') ?>
  <div class="wrap">
    <div class="badge"><?= malawi_flag() ?><?= e(setting('tagline')) ?></div>
    <h1><?= e(setting('hero_line1')) ?> <em><?= e(setting('hero_outline')) ?></em> <?= e(setting('hero_line2')) ?></h1>
    <p class="lede"><?= e(setting('hero_text')) ?></p>
    <div class="btns"><a class="btn" href="contact.php">Talk to an agent</a><a class="btn line" href="players.php">Meet our <?= e(people(true, true)) ?></a></div>
  </div>
</section>

<div class="ticker" aria-hidden="true"><div class="track">
  <?php for ($r = 0; $r < 2; $r++) foreach ($services as $s) echo '<span>' . e($s) . malawi_sun('tick-sun') . '</span>'; ?>
</div></div>

<section>
  <div class="wrap">
    <div class="stats">
      <div><b><?= $agentCount ?></b><span>FIFA-licensed agents</span></div>
      <div><b><?= $playerCount ?></b><span><?= e(people()) ?> represented</span></div>
      <div><b><?= $serviceCount ?></b><span>Services per <?= e(people(false, true)) ?></span></div>
      <div><b><?= e(setting('stat_scouts')) ?></b><span><?= e(setting('stat_scouts_label')) ?></span></div>
    </div>
  </div>
</section>

<section style="padding-top:0">
  <div class="wrap split">
    <div class="media"><img src="<?= e(setting('hero_about')) ?>" alt=""></div>
    <div>
      <div class="kicker">The agency</div>
      <h2>A pioneering agency for Malawian football</h2>
      <p class="quote"><?= e(setting('motto')) ?></p>
      <p class="lede"><?= e($agentsLine) ?></p>
      <a class="btn line" href="about.php" style="margin-top:14px">About the agency</a>
    </div>
  </div>
</section>

<?php if ($featured): ?>
<section style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div><div class="kicker">Our <?= e(people(true, true)) ?></div><h2>Our <?= e(people()) ?></h2></div>
      <a class="btn line" href="players.php">All <?= $playerCount ?> <?= e(people(true, true)) ?></a>
    </div>
    <div class="featured"><?php foreach ($featured as $p) player_card($p); ?></div>
  </div>
</section>
<?php endif; ?>

<section style="padding-top:0">
  <div class="wrap">
    <div class="section-head"><div><div class="kicker">Explore</div><h2>Where to next</h2></div></div>
    <div class="grid-3">
      <a class="link-card" href="services.php"><?= icon('pen') ?><h3>Our services</h3><p>From contract negotiation to trials and transfers, all under FIFA regulations.</p><span class="go">View services</span></a>
      <a class="link-card" href="gallery.php"><?= icon('star') ?><h3>Gallery</h3><p>Photos from matches, trials, signings and agency events.</p><span class="go">Open the gallery</span></a>
      <a class="link-card" href="contact.php"><?= icon('chat') ?><h3>Get represented</h3><p>Players, parents and clubs: call, email or send an enquiry and an agent will reply.</p><span class="go">Contact us</span></a>
    </div>
  </div>
</section>

<?php cta_band(setting('hero_players'), 'Ready for the next level?', 'Your career deserves an agent',
  'Call us on ' . setting('phone_1') . (setting('phone_2') ? ' or ' . setting('phone_2') : '') . ', or send an enquiry online.',
  '<a class="btn" href="contact.php">Send an enquiry</a><a class="btn line" href="' . e(tel(setting('phone_1'))) . '">Call now</a>');
require __DIR__ . '/inc/footer.php';
