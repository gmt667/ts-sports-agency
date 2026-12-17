<?php
// Only used when running PHP's built-in server: php -S localhost:8000 router.php
// (Apache uses the .htaccess files instead.) Blocks private folders that .htaccess normally protects.
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
if (preg_match('#^/(data|inc)(/|$)#i', $path) || preg_match('#/\.#', $path) || preg_match('#^/uploads/.*\.(php|phtml|phar)#i', $path)
    || preg_match('#\.(sqlite|log|md|txt)$#i', $path)) {
    http_response_code(403);
    exit('Forbidden');
}
return false;
