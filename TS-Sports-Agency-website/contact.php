<?php
require __DIR__ . '/inc/public.php';
start_session();
$page = 'contact.php';
$title = 'Contact | ' . setting('site_name');
$desc = 'Contact ' . setting('site_name') . ' in Lilongwe, Malawi.';
$types = ['player' => 'Player looking for representation', 'club' => 'Club or scout', 'parent' => 'Parent or guardian', 'other' => 'Other'];
$errors = []; $sent = false;
$old = ['name' => '', 'phone' => '', 'email' => '', 'type' => $_GET['type'] ?? 'player',
        'message' => isset($_GET['player']) ? 'I would like more information about ' . $_GET['player'] . '.' : ''];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($old as $k => $_) $old[$k] = trim((string)($_POST[$k] ?? ''));
    if (!csrf_ok()) $errors[] = 'Your session expired. Please send the form again.';
    if (!empty($_POST['website'])) $errors[] = 'Spam check failed.';                       // honeypot
    if ((time() - (int)($_SESSION['last_enquiry'] ?? 0)) < 30) $errors[] = 'Please wait a moment before sending another enquiry.';
    if (mb_strlen($old['name']) < 2) $errors[] = 'Enter your name.';
    if ($old['phone'] === '' && $old['email'] === '') $errors[] = 'Give us a phone number or email so we can reply.';
    if ($old['email'] !== '' && !filter_var($old['email'], FILTER_VALIDATE_EMAIL)) $errors[] = 'That email address doesn’t look right.';
    if (mb_strlen($old['message']) < 5) $errors[] = 'Write a short message.';
    if (!isset($types[$old['type']])) $old['type'] = 'other';
    if (!$errors) {
        db()->prepare('INSERT INTO enquiries(name,phone,email,type,message,ip) VALUES(?,?,?,?,?,?)')
            ->execute([mb_substr($old['name'], 0, 120), mb_substr($old['phone'], 0, 40), mb_substr($old['email'], 0, 160),
                       $types[$old['type']], mb_substr($old['message'], 0, 4000), client_ip()]);
        // Also email the agency (works on most hosts; the enquiry is saved in the admin panel either way)
        $to = setting('email');
        if ($to && function_exists('mail')) {
            $body = "New website enquiry\n\nName: {$old['name']}\nPhone: {$old['phone']}\nEmail: {$old['email']}\nType: {$types[$old['type']]}\n\n{$old['message']}";
            $host = preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
            $headers = "From: website@$host" . ($old['email'] ? "\r\nReply-To: {$old['email']}" : '');
            @mail($to, 'Website enquiry: ' . $types[$old['type']], $body, $headers);
        }
        $_SESSION['last_enquiry'] = time();
        $sent = true;
        $old = ['name' => '', 'phone' => '', 'email' => '', 'type' => 'player', 'message' => ''];
    }
}
require __DIR__ . '/inc/header.php';
page_hero(setting('hero_players'), 'Contact', 'Talk to<br>an agent', 'Players looking for representation, clubs looking for talent, or parents with questions: we’re ready to talk.', '75% 30%');
$ico = [
 'ph' => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 005 5L15 12l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/></svg>',
 'ml' => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/></svg>',
 'pin'=> '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
 'wa' => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z"/></svg>',
];
?>
<section>
  <div class="wrap contact-grid">
    <div>
      <div class="kicker">Reach us directly</div>
      <h2 style="margin-bottom:40px">Contact details</h2>
      <div class="c-item"><span class="ico"><?= $ico['ph'] ?></span><div><h4>Phone</h4>
        <?php foreach (PHONE_KEYS as $k): if (setting($k)): ?><a href="<?= e(tel(setting($k))) ?>"><?= e(setting($k)) ?></a><?php endif; endforeach; ?></div></div>
      <?php if (setting('whatsapp')): ?><div class="c-item"><span class="ico"><?= $ico['wa'] ?></span><div><h4>WhatsApp</h4><a href="<?= e(wa(setting('whatsapp'))) ?>" target="_blank" rel="noopener"><?= e(setting('whatsapp')) ?></a></div></div><?php endif; ?>
      <div class="c-item"><span class="ico"><?= $ico['ml'] ?></span><div><h4>Email</h4><a href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a></div></div>
      <div class="c-item"><span class="ico"><?= $ico['pin'] ?></span><div><h4>Postal address</h4><address><?= nl2br(e(setting('address'))) ?></address></div></div>
      <?php if (socials()): ?><div class="follow"><h4>Follow us</h4><?= social_links('socials big-soc') ?></div><?php endif; ?>
    </div>
    <div class="form panel" id="form">
      <h3>Send an enquiry</h3>
      <p>We read every message and reply by phone or email.</p>
      <?php if ($sent): ?><div class="alert" role="status">Thank you. Your enquiry has been sent and an agent will be in touch soon.</div><?php endif; ?>
      <?php if ($errors): ?><div class="alert err" role="alert"><?= implode('<br>', array_map('e', $errors)) ?></div><?php endif; ?>
      <form method="post" action="contact.php#form">
        <?= csrf_field() ?>
        <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="two">
          <label>Full name<input name="name" required maxlength="120" autocomplete="name" value="<?= e($old['name']) ?>"></label>
          <label>Phone<input name="phone" type="tel" maxlength="40" autocomplete="tel" placeholder="+265" value="<?= e($old['phone']) ?>"></label>
        </div>
        <label>Email<input name="email" type="email" maxlength="160" autocomplete="email" value="<?= e($old['email']) ?>"></label>
        <label>I am a
          <select name="type"><?php foreach ($types as $k => $v): ?><option value="<?= $k ?>"<?= $old['type'] === $k ? ' selected' : '' ?>><?= e($v) ?></option><?php endforeach; ?></select>
        </label>
        <label>Message<textarea name="message" required maxlength="4000" placeholder="Tell us about yourself or the player you’re interested in"><?= e($old['message']) ?></textarea></label>
        <button class="btn" type="submit">Send enquiry</button>
      </form>
    </div>
  </div>
</section>

<section style="padding-top:0">
  <div class="wrap">
    <div class="kicker">Who we work with</div>
    <h2 style="margin-bottom:44px">How we can help you</h2>
    <div class="who">
      <div><h3>Players</h3><p>Looking for an agent? Tell us your age, position and current club, and we’ll arrange a conversation.</p></div>
      <div><h3>Clubs and scouts</h3><p>Ask for profiles, footage and availability of any player we represent.</p></div>
      <div><h3>Parents and guardians</h3><p>Questions about representation for a young player? We’ll explain how it works.</p></div>
    </div>
  </div>
</section>
<?php require __DIR__ . '/inc/footer.php';
