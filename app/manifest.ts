import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'حركة تحرير الجزيرة – السودان',
    short_name: 'تحرير الجزيرة',
    description: 'الموقع الرسمي لحركة تحرير الجزيرة – السودان',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8F6F0',
    theme_color: '#0B0F0D',
    dir: 'rtl',
    lang: 'ar',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
