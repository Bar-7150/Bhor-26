import localFont from 'next/font/local';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import SiteSound from '@/components/SiteSound';
import { EDITIONS, pageUrl } from '@/lib/cloudinary';
import './globals.css';

const display = localFont({ src: './fonts/instrument-serif.ttf', variable: '--font-display', weight: '400', display: 'swap' });
const body = localFont({ src: './fonts/instrument-sans.ttf', variable: '--font-body', weight: '400 700', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'Bhor 2k26 | KGEC Official Magazine',
    template: '%s | Bhor 2k26',
  },
  icons: {
    icon: [
      { url: '/assets/bhor-favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/bhor-favicon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/assets/bhor-favicon-32.png',
    apple: [{ url: '/assets/bhor-apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  description:
    "Welcome to Bhor 2k26, the official magazine of Kalyani Government Engineering College! Dive into a vibrant collection of stories, innovations, and creative expressions from the talented students of KGEC. From groundbreaking technical articles and student achievements to artistic showcases and campus life chronicles, Bhor captures the essence of engineering brilliance meets creative passion. Experience the voice of KGEC's diverse community—where every page tells a story of growth, imagination, and excellence.",
  keywords: [
    'KGEC',
    'Kalyani Government Engineering College',
    'magazine',
    'Bhor',
    'Bhor 2k26',
    'Bhor 2026',
    "Bhor '26",
    'student contributions',
    'engineering',
    'creativity',
    'innovation',
  ],
  openGraph: {
    title: 'Bhor 2k26 | KGEC Official Magazine',
    description:
      'The official magazine showcasing the best of KGEC—student stories, innovations, and creative expressions.',
    type: 'website',
    images: [
      {
        url: pageUrl(EDITIONS['2026'].id, 1, 1200),
        width: 1200,
        height: 1697,
        alt: 'Bhor ’26 | KGEC Official Magazine',
      },
    ],
  },
};

export const viewport: Viewport = { themeColor: '#090a0e' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        {children}
        <SiteSound />
      </body>
    </html>
  );
}
