'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Tilt } from '@/components/core/tilt';
import { EDITIONS, pageUrl } from '@/lib/cloudinary';

const COVER_IMAGE_2026 = pageUrl(EDITIONS['2026'].id, 1, 1200);

export default function IssueBook3D() {
  return (
    <div className="issue-book-stage relative flex items-center justify-center py-2">
      {/* Soft ambient glow behind the cover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 scale-110 rounded-full blur-3xl opacity-70"
        style={{
          background:
            'radial-gradient(circle, rgba(36, 57, 115, 0.16) 0%, transparent 70%)',
        }}
      />

      <Tilt
        rotationFactor={22}
        sensitivity={1.3}
        perspective={900}
        isRevese
        springOptions={{
          stiffness: 260,
          damping: 24,
          mass: 0.55,
        }}
        className="relative z-10 w-[min(64vw,17.5rem)] min-[721px]:w-[min(27vw,21.5rem)] aspect-[3/4] touch-pan-y select-none"
      >
        <Link
          href="/read"
          aria-label="Click to read Bhor '26"
          title="Click to read Bhor ’26"
          className="group relative block h-full w-full overflow-hidden border border-[#6b82b7]/50 bg-[#05070e] shadow-[0_28px_60px_-14px_rgba(9,10,14,0.45)] outline-1 outline-transparent transition-shadow duration-300 [backface-visibility:hidden] hover:shadow-[0_34px_70px_-12px_rgba(20,32,68,0.52)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#243973]"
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
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/10 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
          />
        </Link>
      </Tilt>
    </div>
  );
}
