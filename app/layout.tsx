import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { site } from '@/lib/i18n/ar';
import { env } from '@/lib/env';

const kufi = localFont({
  src: [
    { path: '../assets/fonts/Noto-Kufi-Arabic-700.ttf', weight: '700', style: 'normal' },
    { path: '../assets/fonts/Noto-Kufi-Arabic-800.ttf', weight: '800', style: 'normal' },
  ],
  variable: '--font-kufi',
  display: 'swap',
});

const cairo = localFont({
  src: [
    { path: '../assets/fonts/Cairo-400.ttf', weight: '400', style: 'normal' },
    { path: '../assets/fonts/Cairo-600.ttf', weight: '600', style: 'normal' },
    { path: '../assets/fonts/Cairo-700.ttf', weight: '700', style: 'normal' },
    { path: '../assets/fonts/Cairo-800.ttf', weight: '800', style: 'normal' },
  ],
  variable: '--font-cairo',
  display: 'swap',
});

const plex = localFont({
  src: [
    { path: '../assets/fonts/IBM-Plex-Sans-Arabic-400.ttf', weight: '400', style: 'normal' },
    { path: '../assets/fonts/IBM-Plex-Sans-Arabic-500.ttf', weight: '500', style: 'normal' },
    { path: '../assets/fonts/IBM-Plex-Sans-Arabic-600.ttf', weight: '600', style: 'normal' },
  ],
  variable: '--font-plex-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description:
    'الموقع الرسمي لحركة التحرير وحماية السيادة – ولاية الجزيرة: التعريف بالحركة وبرنامجها وبياناتها الرسمية، ونظام العضوية الإلكتروني والبطاقة الإلكترونية.',
  applicationName: site.name,
  keywords: ['حركة التحرير وحماية السيادة', 'السودان', 'الجزيرة', 'عضوية', 'بيانات رسمية'],
  openGraph: {
    type: 'website',
    locale: 'ar_SD',
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: 'الموقع الرسمي لحركة التحرير وحماية السيادة – ولاية الجزيرة.',
    images: [{ url: '/brand/og-image.png', width: 1200, height: 630, alt: site.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${site.name} — ${site.tagline}`,
    description: 'الموقع الرسمي لحركة التحرير وحماية السيادة – ولاية الجزيرة.',
    images: ['/brand/og-image.png'],
  },
  icons: {
    icon: [{ url: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/brand/icon-192.png' }],
  },
  manifest: '/manifest.webmanifest',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#0B0F0D',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${kufi.variable} ${cairo.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
