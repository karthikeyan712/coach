import './globals.css';

export const metadata = {
  title: 'Coach',
  description: 'My personal coach and co-founder',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Coach', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#0c0d10',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
