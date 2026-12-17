<?php
require __DIR__ . '/inc/public.php';
$page = 'players.php';
$title = people() . ' | ' . setting('site_name');
$desc = 'The footballers represented by ' . setting('site_name') . '.';
$players = db()->query('SELECT * FROM players WHERE visible=1 ORDER BY featured DESC, sort, name')->fetchAll();
$positions = array_values(array_unique(array_filter(array_column($players, 'position'))));
require __DIR__ . '/inc/header.php';
page_hero(setting('hero_home'), people(), 'Our<br>' . e(people(true, true)), 'The footballers and coaches ' . setting('site_name') . ' represents. Select a name to see the full profile.', 'center 40%');
?>
<section>
  <div class="wrap">
    <div class="roster-tools">
      <div class="row">
        <label class="search" aria-label="Search <?= e(people(true, true)) ?>"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="q" type="search" placeholder="Search by name"></label>
        <span class="count" id="count"></span>
      </div>
      <?php if ($positions): ?>
      <div class="chips" role="group" aria-label="Filter by position">
        <button class="chip" data-pos="" aria-pressed="true">All</button>
        <?php foreach (POSITIONS as $pos) if (in_array($pos, $positions, true)): ?><button class="chip" data-pos="<?= e($pos) ?>" aria-pressed="false"><?= e(POSITION_PLURALS[$pos] ?? $pos) ?></button><?php endif; ?>
      </div>
      <?php endif; ?>
    </div>
    <div class="roster" id="roster" data-word="<?= e(people(false, true)) ?>" data-words="<?= e(people(true, true)) ?>"><?php foreach ($players as $p) player_card($p); ?></div>
    <p class="empty" id="empty">Nobody matches that search.</p>
  </div>
</section>
<?php
cta_band(setting('hero_players'), 'For clubs and scouts', 'Interested in one of our ' . people(true, true) . '?', 'Ask us for profiles, match footage and availability.', '<a class="btn" href="contact.php?type=club">Request a profile</a>');
require __DIR__ . '/inc/footer.php';
