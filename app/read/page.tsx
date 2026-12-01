'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { pageList, pdf } from '@/content/content';
import { getMagazinePdfUrl } from '@/lib/cloudinary';

const LoadingScreen = () => (
  <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090a0e] text-[#a5b6e3] select-none">
    <div className="mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#303443] border-t-[#a5b6e3]" />
    <p
      className="text-2xl tracking-tight text-[#f0f0ec]"
      style={{ fontFamily: 'var(--font-display), Georgia, serif' }}
    >
      Bhor <span className="text-[#a5b6e3]">’26</span>
    </p>
    <span className="mt-1 text-xs tracking-[0.2em] text-[#aeb3bf] uppercase">
      Opening {pageList.length}-page edition...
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
  const pageParam = searchParams.get('page');
  const initialPage = pageParam ? Math.max(1, parseInt(pageParam, 10) || 1) : 1;
  const resolvedPdfUrl = pdf?.pdf || getMagazinePdfUrl();

  return (
    <Book
      pages={pageList}
      initialPage={initialPage}
      showTOC={false}
      onClose={() => router.push('/')}
      title="Bhor ’26"
      subtitle="A magazine of writing and art"
      pdfUrl={resolvedPdfUrl}
      initialTheme="dark"
    />
  );
}

export default function ReadPage() {
  return (
    <main className="h-screen w-full overflow-hidden bg-[#090a0e]">
      <Suspense fallback={<LoadingScreen />}>
        <ReaderContent />
      </Suspense>
    </main>
  );
}
