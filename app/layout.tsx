import localFont from 'next/font/local';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { EDITIONS, pageUrl } from '@/lib/cloudinary';
import './globals.css';

const display = localFont({ src: './fonts/instrument-serif.ttf', variable: '--font-display', weight: '400', display: 'swap' });
const body = localFont({ src: './fonts/instrument-sans.ttf', variable: '--font-body', weight: '400 700', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000'),
  title: {
    default: 'Bhor ’26 | KGEC Official Magazine',
    template: '%s | Bhor ’26',
  },
  icons: {
    icon: '/assets/kgec-logo.png',
  },
  description:
    "Welcome to Bhor ’26 (Bhor 2026), the official annual magazine of Kalyani Government Engineering College! Dive into a vibrant collection of stories, innovations, visual art, and creative expressions from the talented students of KGEC.",
  keywords: [
    'KGEC',
    'Kalyani Government Engineering College',
    'KGEC Students Union',
    'magazine',
    'Bhor',
    'Bhor 2026',
    "Bhor '26",
    'student contributions',
    'engineering',
    'creativity',
    'innovation',
  ],
  openGraph: {
    title: 'Bhor ’26 | KGEC Official Magazine',
    description:
      'The official 2026 magazine showcasing the best of KGEC—student stories, visual art, innovations, and creative expressions.',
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
      </body>
    </html>
  );
}
