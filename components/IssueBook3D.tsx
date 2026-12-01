'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import type { PageData } from '@/components/Book3DViewer';

const Book3DViewer = dynamic(() => import('@/components/Book3DViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="cover w-[min(64vw,17.5rem)] opacity-75">
        <img
          src="/assets/bhor-orchid.webp"
          alt="Bhor 26 magazine cover"
          width={1200}
          height={675}
          loading="lazy"
        />
      </div>
    </div>
  ),
});

const ISSUE_PREVIEW_PAGES: PageData[] = [
  { front: '/assets/bhor-orchid.webp', back: '/assets/bloom-bud.webp' },
  { front: '/assets/bloom-opening.webp', back: '/assets/bloom-open.webp' },
  { front: '/assets/bhor-bloom.webp', back: '/assets/bhor-gesture.webp' },
  { front: '/assets/bhor-fold.webp', back: '/assets/meadow-bg.jpg' },
  { front: '/assets/bloom-bud.webp', back: '/assets/bloom-open.webp' },
  { front: '/assets/bhor-gesture.webp', back: '/assets/bhor-orchid.webp' },
];

export default function IssueBook3D() {
  const router = useRouter();

  return (
    <div className="issue-book-stage relative h-[min(48svh,23rem)] w-[min(86vw,24rem)] min-[721px]:h-[min(72svh,35rem)] min-[721px]:w-[min(42vw,29rem)]">
      <Book3DViewer
        pages={ISSUE_PREVIEW_PAGES}
        autoAnimate={false}
        showBadge={false}
        glowColor="rgba(140, 175, 240, 0.22)"
        cameraDistance={4.35}
        scale={1.06}
        onNavigateToRead={() => router.push('/read')}
        title="Drag to inspect or click to read Bhor ’26"
      />
    </div>
  );
}
