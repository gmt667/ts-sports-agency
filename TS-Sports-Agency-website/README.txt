TS SPORTS AGENCY — DYNAMIC WEBSITE + ADMIN PANEL
================================================

ADDRESSES (replace yourdomain.com with the real domain)
  Public website:  https://yourdomain.com/
  Admin login:     https://yourdomain.com/admin/

DEFAULT ADMIN LOGIN (created automatically on first visit)
  Username: admin
  Password: TSAgency@2026
  -> The admin panel shows a yellow warning until you change it under "My account".

REQUIREMENTS
  PHP 8.1 or newer with the pdo_sqlite and gd extensions (standard on cPanel hosting).
  No MySQL needed: the database is a single SQLite file in /data that creates itself.

INSTALL (cPanel / shared hosting)
  1. Upload everything in this folder to public_html (or the domain's folder).
  2. Make sure the "data" and "uploads" folders are writable (permission 755, or 775 if needed).
  3. Visit the website once. The database and admin account are created automatically.
  4. Go to /admin/, sign in, and change the password straight away.
  5. Turn on HTTPS (free SSL in cPanel) before giving out the admin address.

WHAT THE ADMIN PANEL MANAGES
  Players      add/edit/hide/delete, photo, position, club, age, foot, bio, YouTube highlights, featured on home page
  Team         staff on the About page, with photos
  Services     list on the Services page and the scrolling strip on the home page
  Gallery      upload many photos at once (e.g. saved from the Facebook page), captions, order
  Enquiries    messages from the Contact page (also emailed to the agency address if the host allows mail)
  Site settings phone numbers, WhatsApp, email, address, social links, home/about text, logo, page background photos
  My account   change password/username, add or remove other admin users

SECURITY BUILT IN
  Passwords hashed (bcrypt), sign-in locked for 15 minutes after 5 wrong attempts, CSRF protection on every form,
  automatic logout after 2 hours idle, uploads re-encoded as images (scripts can't be uploaded),
  /data and /inc blocked from the web, database file has a random name.

BACKUP
  Download the "data" and "uploads" folders. Together they contain everything the admin panel has changed.
