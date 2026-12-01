'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { GlassButton, glassDockClass } from '@/components/ui/glass-button';
import WarpCarousel from '@/components/ui/warp-carousel';
import type { ArchiveEdition } from '@/content/archive';

export interface ArchiveCarouselProps {
  editions: ArchiveEdition[];
}

export function ArchiveCarousel({ editions }: ArchiveCarouselProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);

  const warpCards = useMemo(
    () => editions.map((edition) => edition.warpCard),
    [editions]
  );

  const count = editions.length;
  const activeEdition = editions[activeIndex] ?? editions[0];

  const handleStep = (delta: number) => {
    setActiveIndex((prev) => ((prev + delta) % count + count) % count);
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#f4f5f8]">
      {/* Full-viewport Warp Carousel */}
      <WarpCarousel
        cards={warpCards}
        index={activeIndex}
        onIndexChange={setActiveIndex}
        autoplay
        interval={3.8}
        step={1}
        background="#f4f5f8"
        warp={1}
        ariaLabel="Previous Bhor editions carousel"
        className="h-full w-full"
        style={{ aspectRatio: 'auto' }}
      />

      {/* Center clickable hit area to open active edition */}
      <Link
        href={activeEdition.href}
        aria-label={`Open ${activeEdition.year} ${activeEdition.title}`}
        className="absolute top-[16%] left-1/2 z-10 h-[62%] w-[46%] -translate-x-1/2 rounded-2xl sm:w-[24%]"
      />

      {/* Top-Left Enlarged Back-to-Home Liquid Glass Arrow */}
      <div className="pointer-events-auto absolute top-5 left-5 z-30 sm:top-8 sm:left-8">
        <GlassButton
          size="icon-lg"
          tone="light"
          onClick={() => router.push('/')}
          aria-label="Back to home"
          title="Back to home"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </GlassButton>
      </div>

      {/* Left & Right Liquid Glass Arrows */}
      <div className="pointer-events-none absolute inset-y-0 left-3 z-20 flex items-center sm:left-6">
        <GlassButton
          size="icon"
          tone="light"
          onClick={() => handleStep(-1)}
          aria-label="Previous edition"
          wrapClassName="pointer-events-auto"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </GlassButton>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-3 z-20 flex items-center sm:right-6">
        <GlassButton
          size="icon"
          tone="light"
          onClick={() => handleStep(1)}
          aria-label="Next edition"
          wrapClassName="pointer-events-auto"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </GlassButton>
      </div>

      {/* Overlaid Centered Bottom Year Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 px-4 sm:bottom-7 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-center">
          {/* Year Pills & View Action in horizontal middle */}
          <div
            data-tone="light"
            className={`${glassDockClass} pointer-events-auto flex flex-wrap items-center justify-center gap-1 px-2 py-1.5 sm:gap-1.5 sm:px-2.5 sm:py-2`}
          >
            {editions.map((edition, idx) => (
              <GlassButton
                key={edition.id}
                size="sm"
                tone={idx === activeIndex ? 'accent-light' : 'light'}
                onClick={() => setActiveIndex(idx)}
                className="font-mono text-xs"
              >
                {edition.year}
              </GlassButton>
            ))}

            <span className="mx-0.5 h-4 w-px bg-black/15" />

            <GlassButton
              size="sm"
              tone="light"
              onClick={() => router.push(activeEdition.href)}
              contentClassName="gap-1.5"
              aria-label={`View ${activeEdition.year} edition`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>View</span>
            </GlassButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ArchiveCarousel;
