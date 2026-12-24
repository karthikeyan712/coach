import './globals.css';

export const metadata = {
  title: 'Coach',
  description: 'My personal coach and co-founder',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Coach', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon-192.png?v=3', apple: '/apple-touch-icon.png?v=3' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f1b2d',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Fredoka:wght@500;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
