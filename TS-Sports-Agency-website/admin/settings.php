<?php
require __DIR__ . '/_init.php';
require_login();
require_post_csrf();

$text = [
  'General' => [
    'site_name' => ['Agency name (browser tabs, footer, emails)', 'input'],
    'people_word' => ['What the website calls the people you represent (menu, page title, counts) — e.g. Clients or Athletes', 'input'],
  ],
  'Contact details' => [
    'phone_1' => ['Phone 1', 'input'], 'phone_2' => ['Phone 2', 'input'], 'phone_3' => ['Phone 3 (mobile)', 'input'], 'whatsapp' => ['WhatsApp number (shows the green chat button)', 'input'],
    'email' => ['Email (enquiries are also sent here)', 'email'], 'address' => ['Address', 'textarea'],
  ],
  'Social media links' => [
    'facebook' => ['Facebook', 'url'], 'instagram' => ['Instagram', 'url'], 'x' => ['X (Twitter)', 'url'], 'tiktok' => ['TikTok', 'url'], 'youtube' => ['YouTube', 'url'],
  ],
  'Home page text' => [
    'tagline' => ['Tagline (top bar and badge)', 'input'], 'hero_line1' => ['Headline, first part', 'input'],
    'hero_outline' => ['Headline, gold outlined word', 'input'], 'hero_line2' => ['Headline, last part', 'input'],
    'hero_text' => ['Introduction under the headline', 'textarea'], 'motto' => ['Motto (gold quote)', 'textarea'],
    'agents_line' => ['Sentence under the motto (leave empty to build it automatically from the Team page)', 'textarea'],
    'stat_scouts' => ['Fourth number in the stats row', 'input'], 'stat_scouts_label' => ['Label for that number', 'input'],
  ],
  'About page text' => [
    'about_intro' => ['Intro under the page title', 'textarea'], 'about_story' => ['Our story (leave a blank line between paragraphs)', 'textarea'],
    'fifa_title' => ['Licence box heading', 'input'], 'fifa_text' => ['Licence box text', 'textarea'],
    'principles' => ['“Three things we never compromise” — one per line, written as  Title | description', 'textarea'],
  ],
  'Services page' => [
    'steps' => ['“From pitch to contract” steps — one per line, written as  Title | description', 'textarea'],
  ],
];
$images = ['logo' => 'Logo (PNG with transparent background is best)', 'hero_home' => 'Home page background', 'hero_about' => 'About and Gallery background', 'hero_players' => 'Services and Contact background'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($text as $group) foreach ($group as $k => [, $type]) {
        if (!array_key_exists($k, $_POST)) continue;
        $v = trim((string)$_POST[$k]);
        if ($type === 'url' && $v !== '' && !filter_var($v, FILTER_VALIDATE_URL)) { flash("The $k link isn’t a valid web address.", 'err'); redirect('settings.php'); }
        if ($k === 'site_name' && $v === '') { flash('The agency name can’t be empty.', 'err'); redirect('settings.php'); }
        save_setting($k, $v);
    }
    foreach ($images as $k => $_) {
        [$path, $err] = upload_image($_FILES[$k] ?? [], 'site', $k === 'logo' ? 600 : 2200);
        if ($err) { flash("$err ($k)", 'err'); redirect('settings.php#images'); }
        if ($path) { $old = setting($k); if (str_starts_with($old, 'uploads/')) delete_upload($old); save_setting($k, $path); }
        if ($k === 'logo' && isset($_POST['remove_logo'])) { delete_upload(setting('logo')); save_setting('logo', 'assets/img/logo-crest.png'); }
    }
    flash('Settings saved. The website is updated.'); redirect('settings.php');
}
admin_head('Site settings', 'settings.php'); ?>
<form method="post" enctype="multipart/form-data">
  <?= csrf_field() ?>
  <?php foreach ($text as $title => $fields): ?>
  <section class="box">
    <div class="box-head"><h2><?= e($title) ?></h2></div>
    <div class="fields pad">
      <?php foreach ($fields as $k => [$label, $type]): ?>
        <label class="<?= $type === 'textarea' ? 'full' : '' ?>"><?= e($label) ?>
          <?php if ($type === 'textarea'): ?><textarea name="<?= $k ?>" rows="<?= in_array($k, ['about_story','principles','steps'], true) ? 7 : 3 ?>"><?= e(setting($k)) ?></textarea>
          <?php else: ?><input name="<?= $k ?>" type="<?= $type === 'input' ? 'text' : $type ?>" value="<?= e(setting($k)) ?>"><?php endif; ?>
        </label>
      <?php endforeach; ?>
    </div>
  </section>
  <?php endforeach; ?>
  <section class="box" id="images">
    <div class="box-head"><h2>Logo and page photos</h2></div>
    <div class="img-grid pad">
      <?php foreach ($images as $k => $label): $v = setting($k); ?>
        <div class="img-set">
          <div class="photo-drop wide<?= $k === 'logo' ? ' logo-bg' : '' ?>"><img id="pv-<?= $k ?>" src="<?= e(img($v)) ?>" alt="" <?= $v ? '' : 'hidden' ?>><?php if (!$v): ?><span class="ph-init">No logo yet</span><?php endif; ?></div>
          <strong><?= e($label) ?></strong>
          <label class="file">Replace<input type="file" name="<?= $k ?>" accept="image/jpeg,image/png,image/webp" data-preview="pv-<?= $k ?>"></label>
          <?php if ($k === 'logo' && $v): ?><label class="check"><input type="checkbox" name="remove_logo"> Go back to the standard TS Sports crest logo</label><?php endif; ?>
        </div>
      <?php endforeach; ?>
    </div>
  </section>
  <div class="sticky-save"><button class="btn">Save all settings</button></div>
</form>
<?php admin_foot();
