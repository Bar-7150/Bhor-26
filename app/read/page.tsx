'use client';

import { Suspense, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  EDITIONS,
  buildEditionPages,
  getMagazinePdfUrl,
  resolveEditionKey,
} from '@/lib/cloudinary';

const LoadingScreen = ({ label = 'Bhor ’26', count }: { label?: string; count?: number }) => (
  <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-[#243973] select-none">
    <div className="mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#d8dfee] border-t-[#243973]" />
    <p
      className="text-2xl tracking-tight text-[#090a0e]"
      style={{ fontFamily: 'var(--font-display), Georgia, serif' }}
    >
      {label}
    </p>
    <span className="mt-1 text-xs tracking-[0.2em] text-[#555a66] uppercase">
      {count ? `Opening ${count}-page edition...` : 'Opening edition...'}
    </span>
  </div>
);

// Dynamic import with SSR disabled for browser-only flipbook engine
const Book = dynamic(() => import('@/components/Book'), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

function ReaderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editionKey = resolveEditionKey(searchParams.get('edition'));
  const config = EDITIONS[editionKey];

  const editionPages = useMemo(() => buildEditionPages(editionKey, 1400), [editionKey]);
  const pageParam = searchParams.get('page');
  const initialPage = pageParam ? Math.max(1, parseInt(pageParam, 10) || 1) : 1;
  const resolvedPdfUrl = getMagazinePdfUrl(editionKey);

  return (
    <Book
      key={editionKey}
      pages={editionPages}
      initialPage={initialPage}
      showTOC={false}
      onClose={() => router.push(editionKey === '2026' ? '/#issue' : '/archive')}
      title={config.title}
      subtitle={config.subtitle}
      pdfUrl={resolvedPdfUrl}
      initialTheme="light"
    />
  );
}

export default function ReadPage() {
  return (
    <main className="h-screen w-full overflow-hidden bg-white">
      <Suspense fallback={<LoadingScreen />}>
        <ReaderContent />
      </Suspense>
    </main>
  );
}
