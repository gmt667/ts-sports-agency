</main>
<footer><div class="mw-stripe" aria-hidden="true"><i></i><i></i><i></i></div><div class="wrap">
  <div class="foot">
    <div>
      <a class="brand" href="index.php"><?php if (setting('logo')): ?><img class="logo wordmark" src="<?= e(setting('logo')) ?>" alt="<?= e(setting('site_name')) ?>"><?php else: ?><span class="crest">TS</span><span><b>TS Sports</b><small>Agency · Malawi</small></span><?php endif; ?></a>
      <p>FIFA-licensed football agents representing Malawian players and connecting them with clubs at home and abroad.</p>
      <?= social_links('socials foot-soc') ?>
    </div>
    <div>
      <h4>Pages</h4>
      <ul>
        <li><a href="index.php">Home</a></li><li><a href="about.php">About</a></li><li><a href="services.php">Services</a></li>
        <li><a href="players.php"><?= e(people()) ?></a></li><li><a href="gallery.php">Gallery</a></li><li><a href="contact.php">Contact</a></li>
      </ul>
    </div>
    <div>
      <h4>Get in touch</h4>
      <ul>
        <?php foreach (PHONE_KEYS as $k): if (setting($k)): ?><li><a href="<?= e(tel(setting($k))) ?>"><?= e(setting($k)) ?></a></li><?php endif; endforeach; ?>
        <li><a href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a></li>
        <li><?= nl2br(e(setting('address'))) ?></li>
      </ul>
    </div>
  </div>
  <div class="legal"><span>© <?= date('Y') ?> <?= e(setting('site_name')) ?>. All rights reserved.</span><span class="proud"><?= malawi_flag() ?>Proudly Malawian</span><span>Agents licensed under the FIFA Football Agent Regulations</span></div>
</div></footer>
<?php if (setting('whatsapp')): ?>
<a class="wa-float" href="<?= e(wa(setting('whatsapp'))) ?>" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
  <svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 3a13 13 0 00-11.2 19.6L3 29l6.6-1.7A13 13 0 1016 3zm0 23.6a10.6 10.6 0 01-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1116 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 01-4.3-3.8c-.3-.6.3-.5.9-1.7a.6.6 0 000-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 00-.9.4 3.7 3.7 0 00-1.1 2.7 6.4 6.4 0 001.3 3.4 14.7 14.7 0 005.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 002.2-1.6 2.8 2.8 0 00.2-1.6c-.1-.1-.3-.2-.6-.4z"/></svg>
</a>
<?php endif; ?>
<script src="<?= asset('assets/js/site.js') ?>"></script>
</body>
</html>
