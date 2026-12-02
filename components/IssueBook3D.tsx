'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Tilt } from '@/components/core/tilt';
import { EDITIONS, pageUrl } from '@/lib/cloudinary';

const COVER_IMAGE_2026 = pageUrl(EDITIONS['2026'].id, 1, 1200);
const BOOK_DEPTH = 22;
const HALF_DEPTH = BOOK_DEPTH / 2;

const PAPER_EDGE_H =
  'repeating-linear-gradient(90deg, #f6f4ee 0px, #e4e0d5 1.5px, #fbfaf7 3px)';
const PAPER_EDGE_V =
  'repeating-linear-gradient(180deg, #f6f4ee 0px, #e4e0d5 1.5px, #fbfaf7 3px)';

export default function IssueBook3D() {
  return (
    <div className="issue-book-stage relative flex items-center justify-center py-2">
      {/* Soft ambient glow behind the book */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 scale-110 rounded-full blur-3xl opacity-70"
        style={{
          background:
            'radial-gradient(circle, rgba(36, 57, 115, 0.16) 0%, transparent 70%)',
        }}
      />

      <Tilt
        rotationFactor={24}
        sensitivity={1.35}
        perspective={950}
        isRevese
        springOptions={{
          stiffness: 260,
          damping: 24,
          mass: 0.55,
        }}
        className="relative z-10 w-[min(64vw,17.5rem)] min-[721px]:w-[min(27vw,21.5rem)] aspect-[3/4] touch-pan-y select-none"
      >
        <div
          className="relative h-full w-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Back cover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 border border-[#1a2544] bg-[#080b14] shadow-[0_32px_68px_-14px_rgba(9,10,14,0.52)]"
            style={{
              transform: `translateZ(-${HALF_DEPTH}px) rotateY(180deg)`,
            }}
          />

          {/* Left spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-0 origin-left"
            style={{
              width: `${BOOK_DEPTH}px`,
              transform: `translateZ(${HALF_DEPTH}px) rotateY(90deg)`,
              background:
                'linear-gradient(90deg, #070a14 0%, #17254a 45%, #23376c 72%, #0a0f1e 100%)',
              boxShadow: 'inset 0 0 8px rgba(0,0,0,0.65)',
            }}
          />

          {/* Right page-block fore-edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[3px] right-[2px] bottom-[3px] origin-right"
            style={{
              width: `${BOOK_DEPTH - 2}px`,
              transform: `translateZ(${HALF_DEPTH - 1}px) rotateY(-90deg)`,
              backgroundImage: PAPER_EDGE_H,
              boxShadow:
                'inset 3px 0 8px rgba(20, 28, 48, 0.25), inset -2px 0 4px rgba(20, 28, 48, 0.14)',
            }}
          />

          {/* Top page-block edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] right-[3px] left-[2px] origin-top"
            style={{
              height: `${BOOK_DEPTH - 2}px`,
              transform: `translateZ(${HALF_DEPTH - 1}px) rotateX(-90deg)`,
              backgroundImage: PAPER_EDGE_V,
              boxShadow: 'inset 0 3px 8px rgba(20, 28, 48, 0.22)',
            }}
          />

          {/* Bottom page-block edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[3px] bottom-[2px] left-[2px] origin-bottom"
            style={{
              height: `${BOOK_DEPTH - 2}px`,
              transform: `translateZ(${HALF_DEPTH - 1}px) rotateX(90deg)`,
              backgroundImage: PAPER_EDGE_V,
              boxShadow: 'inset 0 -3px 8px rgba(20, 28, 48, 0.28)',
            }}
          />

          {/* Front cover */}
          <Link
            href="/read"
            aria-label="Click to read Bhor '26"
            title="Click to read Bhor ’26"
            style={{ transform: `translateZ(${HALF_DEPTH}px)` }}
            className="group relative block h-full w-full overflow-hidden border border-[#6b82b7]/55 bg-[#05070e] shadow-[0_24px_54px_-14px_rgba(9,10,14,0.42)] outline-1 outline-transparent transition-shadow duration-300 [backface-visibility:hidden] hover:shadow-[0_34px_70px_-12px_rgba(20,32,68,0.52)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#243973]"
          >
            <Image
              src={COVER_IMAGE_2026}
              alt="Bhor ’26 magazine cover"
              width={1241}
              height={1755}
              sizes="(max-width: 720px) 64vw, 344px"
              draggable={false}
              className="h-full w-full object-cover object-center"
            />
            {/* Spine crease highlight along left edge */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-4"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(0,0,0,0.34) 5px, rgba(255,255,255,0.08) 9px, transparent 16px)',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/10 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
            />
          </Link>
        </div>
      </Tilt>
    </div>
  );
}
