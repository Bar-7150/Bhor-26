'use client';

import Image from 'next/image';
import Link from 'next/link';
import ButterflyStage from '@/components/ui/ButterflyStage';
import { OPENING_ASSETS } from '@/lib/opening-assets';

export default function NotFoundStage() {

  return (
    <main className="relative h-screen w-full overflow-hidden bg-[#080a10] text-white select-none">
      <ButterflyStage
        videoSources={OPENING_ASSETS.videos}
        count={6}
        flightSpeed={0.95}
        butterflyColorProgress={0}
        mouseParallax
        dualRays
        active
        sideRaysProps={{
          origin: 'top-right',
          rayColor1: '#eef4ff',
          rayColor2: '#7aa7ff',
          speed: 1.5,
          intensity: 1.75,
          spread: 2.2,
          density: 5.5,
          sharpness: 0.48,
          falloff: 1.5,
          glow: 1.6,
          dust: 0.35,
          followMouse: true,
          mouseInfluence: 0.55,
          opacity: 0.85,
        }}
      >
        {/* Top-left Bhor logo back to home */}
        <div className="relative flex h-screen flex-col items-center justify-center px-6 text-center">
          <Link
            href="/"
            aria-label="Back to Bhor 2026 home"
            className="absolute top-6 left-6 z-20 inline-block opacity-90 transition-opacity hover:opacity-100 sm:top-9 sm:left-10"
          >
            <Image
              src="/assets/bhor-logo-white.webp"
              alt="ভোর ২০২৬ — Bhor 2026"
              width={776}
              height={428}
              priority
              sizes="120px"
              className="h-9 w-auto object-contain sm:h-11"
            />
          </Link>

          {/* Soft ambient glow behind 404 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl opacity-45 sm:h-96 sm:w-96"
            style={{
              background:
                'radial-gradient(circle, rgba(122, 167, 255, 0.25) 0%, transparent 70%)',
            }}
          />

          {/* Large 404 */}
          <h1
            className="relative z-10 text-[clamp(6.5rem,22vw,16rem)] leading-[0.84] font-normal tracking-[-0.04em] text-white drop-shadow-[0_14px_48px_rgba(0,0,0,0.8)]"
            style={{ fontFamily: 'var(--font-display), Georgia, serif' }}
          >
            404
          </h1>

          {/* Mirrored Pixel-Art Flourish Ornament */}
          <div
            aria-hidden="true"
            className="relative z-10 mt-4 flex items-center justify-center gap-2 opacity-80 sm:mt-5"
          >
            <Image
              src="/assets/about-ornament.webp"
              alt=""
              width={701}
              height={276}
              style={{ imageRendering: 'pixelated' }}
              className="h-auto w-20 brightness-0 invert sm:w-24"
            />
            <Image
              src="/assets/about-ornament.webp"
              alt=""
              width={701}
              height={276}
              style={{ imageRendering: 'pixelated' }}
              className="h-auto w-20 -scale-x-100 brightness-0 invert sm:w-24"
            />
          </div>

          <p className="relative z-10 mt-5 max-w-md font-sans text-sm leading-relaxed tracking-wide text-[#cbd8f6]/85 sm:text-base">
            This page has drifted beyond the margin.
          </p>

          <div className="relative z-10 mt-8">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 border-b border-white/25 pb-1 font-sans text-xs font-medium tracking-[0.22em] text-white/80 uppercase transition-colors hover:border-white hover:text-white"
            >
              <span aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-x-1">
                ←
              </span>
              <span>Go to Home</span>
            </Link>
          </div>
        </div>
      </ButterflyStage>
    </main>
  );
}
