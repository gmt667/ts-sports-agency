export const dynamic = 'force-dynamic';
export const metadata = { title: 'TS Sports Admin', robots: { index: false, follow: false } };

export default function AdminRoot({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="/assets/css/admin.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
