<?php
require __DIR__ . '/inc/public.php';
$page = 'services.php';
$title = 'Services | ' . setting('site_name');
$desc = 'Contract negotiation, transfers, trials, legal advice and more for Malawian footballers.';
$services = db()->query('SELECT * FROM services WHERE visible=1 ORDER BY sort,id')->fetchAll();
$steps = pairs('steps');
require __DIR__ . '/inc/header.php';
page_hero(setting('hero_players'), 'Services', 'What we<br>do', 'Every service is set out in our representation agreement and delivered in line with the FIFA Football Agent Regulations.', '70% 30%');
?>
<section>
  <div class="wrap">
    <div class="section-head"><div><div class="kicker">Our services</div><h2><?= count($services) ?> ways we work for you</h2></div></div>
    <div class="svc-grid">
      <?php foreach ($services as $s): ?>
        <div class="svc"><?= icon($s['icon']) ?><h3><?= e($s['title']) ?></h3><p><?= e($s['description']) ?></p></div>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<section style="padding-top:0">
  <div class="wrap">
    <div class="kicker">How it works</div>
    <h2 style="margin-bottom:54px">From pitch to contract</h2>
    <ol class="steps">
      <?php foreach ($steps as [$t, $d]): ?><li><h4><?= e($t) ?></h4><p><?= e($d) ?></p></li><?php endforeach; ?>
    </ol>
  </div>
</section>
<?php
cta_band(setting('hero_about'), '', 'Need one of these services?', 'Tell us about your situation and an agent will get back to you.',
  '<a class="btn" href="contact.php">Send an enquiry</a>' . (setting('phone_2') ? '<a class="btn line" href="' . e(tel(setting('phone_2'))) . '">Call ' . e(setting('phone_2')) . '</a>' : ''));
require __DIR__ . '/inc/footer.php';
