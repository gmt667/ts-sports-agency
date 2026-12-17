<?php
/** @var string $page  @var string $title  @var string $desc */
$site = setting('site_name', 'TS Sports Agency');
$nav = ['index.php' => 'Home', 'about.php' => 'About', 'services.php' => 'Services', 'players.php' => people(), 'gallery.php' => 'Gallery'];
$logo = setting('logo');
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($title ?? $site) ?></title>
<meta name="description" content="<?= e($desc ?? setting('hero_text')) ?>">
<meta property="og:title" content="<?= e($title ?? $site) ?>">
<meta property="og:description" content="<?= e($desc ?? setting('hero_text')) ?>">
<meta property="og:image" content="<?= e($ogImage ?? setting('hero_home')) ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= asset('assets/css/style.css') ?>">
<link rel="icon" href="assets/img/favicon.png">
</head>
<body>
<div class="mw-stripe" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="topbar"><div class="wrap">
  <span class="hide-sm tb-left"><?= malawi_flag() ?><?= e(setting('tagline')) ?></span>
  <span class="tb-right"><?= social_links('socials tb-soc hide-sm') ?><a href="<?= e(tel(setting('phone_1'))) ?>"><?= e(setting('phone_1')) ?></a><span class="hide-sm"> &nbsp;|&nbsp; </span><a class="hide-sm" href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a></span>
</div></div>
<header class="site"><div class="wrap">
  <a class="brand" href="index.php" aria-label="<?= e($site) ?> home">
    <?php if ($logo): ?><img class="logo wordmark" src="<?= e($logo) ?>" alt="<?= e($site) ?>"><?php else: ?><span class="crest">TS</span><span><b>TS Sports</b><small>Agency · Malawi</small></span><?php endif; ?>
  </a>
  <button class="menu-btn" aria-label="Open menu" aria-expanded="false"><span></span></button>
  <nav class="main" aria-label="Main"><ul>
    <?php foreach ($nav as $href => $label): ?>
      <li><a href="<?= $href ?>"<?= $page === $href ? ' aria-current="page"' : '' ?>><?= $label ?></a></li>
    <?php endforeach; ?>
    <li class="cta"><a href="contact.php"<?= $page === 'contact.php' ? ' aria-current="page"' : '' ?>>Contact us</a></li>
  </ul></nav>
</div></header>
<main>
