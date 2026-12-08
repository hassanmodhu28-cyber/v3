import type { Metadata, Viewport } from 'next';
import { basePath } from '@/lib/basePath';
import { AppProviders } from '@/state/AppProviders';
import './globals.css';

const APP_NAME = 'IronLog';
const APP_DESCRIPTION =
  'Offline-first gym tracker — log sets, time your rest, and watch the progress come.';

export const metadata: Metadata = {
  title: { default: APP_NAME, template: '%s · IronLog' },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  manifest: `${basePath()}/manifest.json`,
  icons: {
    icon: [{ url: `${basePath()}/favicon.svg`, type: 'image/svg+xml' }],
    apple: [{ url: `${basePath()}/icons/apple-touch-icon.png`, sizes: '180x180' }],
  },
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false },
  other: { 'mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets content flow under the iPhone notch and home indicator; the shell
  // pads with env(safe-area-inset-*) instead.
  viewportFit: 'cover',
  themeColor: '#0B0B10',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-ink text-content">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
