'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Component, type ReactNode } from 'react';
import type { PageData } from '@/components/Book3DViewer';
import { EDITIONS, pageUrl } from '@/lib/cloudinary';

const COVER_IMAGE_2026 = pageUrl(EDITIONS['2026'].id, 1, 1000);
const BACK_COVER_IMAGE_2026 = pageUrl(EDITIONS['2026'].id, EDITIONS['2026'].totalPages, 1000);

const StaticCoverFallback = () => (
  <div className="flex h-full w-full items-center justify-center">
    <div className="cover w-[min(64vw,17.5rem)] opacity-90">
      <img
        src={COVER_IMAGE_2026}
        alt="Bhor 26 magazine cover"
        width={1241}
        height={1755}
        loading="lazy"
      />
    </div>
  </div>
);

class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <StaticCoverFallback />;
    return this.props.children;
  }
}

const Book3DViewer = dynamic(() => import('@/components/Book3DViewer'), {
  ssr: false,
  loading: () => <StaticCoverFallback />,
});

// Page 1 is front cover; pages 2..9 preview opening spreads; last page (80) is back cover
const ISSUE_PREVIEW_PAGES: PageData[] = [
  { front: COVER_IMAGE_2026, back: pageUrl(EDITIONS['2026'].id, 2, 1000) },
  { front: pageUrl(EDITIONS['2026'].id, 3, 1000), back: pageUrl(EDITIONS['2026'].id, 4, 1000) },
  { front: pageUrl(EDITIONS['2026'].id, 5, 1000), back: pageUrl(EDITIONS['2026'].id, 6, 1000) },
  { front: pageUrl(EDITIONS['2026'].id, 7, 1000), back: pageUrl(EDITIONS['2026'].id, 8, 1000) },
  { front: pageUrl(EDITIONS['2026'].id, 9, 1000), back: pageUrl(EDITIONS['2026'].id, 10, 1000) },
  { front: pageUrl(EDITIONS['2026'].id, 79, 1000), back: BACK_COVER_IMAGE_2026 },
];

export default function IssueBook3D() {
  const router = useRouter();

  return (
    <div className="issue-book-stage relative h-[min(45svh,21rem)] w-[min(86vw,24rem)] min-[721px]:h-[min(64svh,31rem)] min-[721px]:w-[min(40vw,28rem)]">
      <ViewerBoundary>
        <Book3DViewer
          pages={ISSUE_PREVIEW_PAGES}
          autoAnimate={false}
          showBadge={false}
          glowColor="rgba(36, 57, 115, 0.14)"
          cameraDistance={4.35}
          scale={1.06}
          onNavigateToRead={() => router.push('/read')}
          title="Drag to inspect or click to read Bhor ’26"
        />
      </ViewerBoundary>
    </div>
  );
}
