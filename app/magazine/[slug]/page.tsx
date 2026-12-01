import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { pageUrl, pdfDownload } from '@/lib/cloudinary';
import { getPageCount } from '@/lib/cloudinary.server';
import Reader from './reader';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: 'Read the magazine' };

export default async function MagazinePage({ params }: Props) {
  const { slug } = await params;
  const id = `bhor-magazine/${slug}`;

  let count: number;
  try {
    count = await getPageCount(id);
    if (!Number.isInteger(count) || count < 1) throw new Error('No pages');
  } catch {
    notFound();
  }

  const pages = Array.from({ length: count }, (_, i) => pageUrl(id, i + 1, 1400));
  // The full PDF may be too large for Cloudinary; prefer an external host if configured.
  const pdfUrl = process.env.NEXT_PUBLIC_MAGAZINE_PDF_URL || pdfDownload(id);

  return <Reader pages={pages} pdfUrl={pdfUrl} />;
}
