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
  themeColor: '#0e1014',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
