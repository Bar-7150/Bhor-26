'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TextEffect } from './core/text-effect';
import BhorPreloader from './ui/BhorPreloader';
import ButterflyStage from './ui/ButterflyStage';
import DitheredPixelReveal from './ui/DitheredPixelReveal';

const VIDEO_SOURCES = [
  '/videos/dithered-video-1.mp4',
  '/videos/dithered-video-2.mp4',
];

const MEADOW_BG_SRC = '/assets/meadow-bg.jpg';
const KGEC_LOGO_SRC = '/assets/kgec-logo.png';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

let hasPlayedPreloaderInDocument = false;

export function OpeningStage() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);

  const [isPreloading, setIsPreloading] = useState<boolean>(() => !hasPlayedPreloaderInDocument);
  const [scrollProgress, setScrollProgress] = useState(0);

  const handlePreloadComplete = useCallback(() => {
    hasPlayedPreloaderInDocument = true;
    setIsPreloading(false);
  }, []);

  useEffect(() => {
    const updateTarget = () => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight);
      targetScrollRef.current = clamp01(-rect.top / maxScroll);
    };

    updateTarget();
    window.addEventListener('scroll', updateTarget, { passive: true });
    window.addEventListener('resize', updateTarget, { passive: true });

    let rafId = 0;
    const tick = () => {
      const diff = targetScrollRef.current - currentScrollRef.current;
      if (Math.abs(diff) > 0.0004) {
        currentScrollRef.current += diff * 0.14;
        setScrollProgress(currentScrollRef.current);
      } else if (currentScrollRef.current !== targetScrollRef.current) {
        currentScrollRef.current = targetScrollRef.current;
        setScrollProgress(currentScrollRef.current);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTarget);
      window.removeEventListener('resize', updateTarget);
    };
  }, []);

  // Phase 1 (0.04 -> 0.66): Pixelated top-and-bottom opening reveals the dithered colorful meadow
  const revealProgress = smoothstep(0.04, 0.66, scrollProgress);
  // Phase 2 (0.60 -> 0.94): After the meadow appears, butterflies bloom into vivid color
  const butterflyColorProgress = smoothstep(0.6, 0.94, scrollProgress);

  // Fade centered crest & college title away smoothly on scroll
  const introOpacity = 1 - smoothstep(0.02, 0.25, scrollProgress);
  // Reveal "Student Union Presents" smoothly once the dithered meadow opens
  const presentsProgress = smoothstep(0.68, 0.94, scrollProgress);

  // Keep SideRays radiant on black intro, softer over the bright dithered meadow
  const raysOpacity = 0.95 - revealProgress * 0.38;

  return (
    <section
      ref={scrollContainerRef}
      aria-label="Kalyani Government Engineering College opening stage"
      className="relative h-[320vh] w-full bg-black text-white"
    >
      {isPreloading && <BhorPreloader durationMs={4200} onComplete={handlePreloadComplete} />}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <ButterflyStage
          videoSources={VIDEO_SOURCES}
          count={8}
          flightSpeed={1}
          butterflyColorProgress={butterflyColorProgress}
          mouseParallax
          dualRays
          backgroundLayer={
            <DitheredPixelReveal
              src={MEADOW_BG_SRC}
              revealProgress={revealProgress}
              pixelSize={1}
              revealBlockSize={22}
              colorLevels={7}
            />
          }
          sideRaysProps={{
            origin: 'top-right',
            rayColor1: '#eef4ff',
            rayColor2: '#7aa7ff',
            speed: 1.8,
            intensity: 1.9,
            spread: 2.2,
            density: 5.5,
            sharpness: 0.48,
            falloff: 1.5,
            glow: 1.8,
            dust: 0.35,
            followMouse: true,
            mouseInfluence: 0.58,
            opacity: raysOpacity,
          }}
        >
          <div className="relative flex h-screen items-center justify-center px-6 sm:px-12">
            {/* Top-left KGEC crest with generous corner spacing */}
            <img
              src={KGEC_LOGO_SRC}
              alt="Kalyani Government Engineering College crest"
              width={96}
              height={96}
              style={{
                opacity: introOpacity,
                transform: `translateY(${(-scrollProgress * 24).toFixed(1)}px)`,
                pointerEvents: introOpacity < 0.1 ? 'none' : 'auto',
              }}
              className="absolute top-6 left-6 h-14 w-14 object-contain drop-shadow-[0_0_24px_rgba(165,182,227,0.35)] select-none sm:top-9 sm:left-10 sm:h-20 sm:w-20"
            />

            {/* Centered College Name with TextEffect per-char fade animation */}
            <div
              className="mx-auto flex max-w-4xl flex-col items-center text-center select-none"
              style={{
                opacity: introOpacity,
                transform: `translateY(${(-scrollProgress * 36).toFixed(1)}px)`,
                pointerEvents: introOpacity < 0.1 ? 'none' : 'auto',
              }}
            >
              {!isPreloading && (
                <h2 className="font-sans text-2xl leading-tight font-semibold tracking-[0.12em] uppercase sm:text-4xl md:text-5xl">
                  <TextEffect
                    as="span"
                    per="char"
                    preset="fade"
                    delay={0.08}
                    className="block text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
                  >
                    KALYANI GOVERNMENT
                  </TextEffect>
                  <TextEffect
                    as="span"
                    per="char"
                    preset="fade"
                    delay={0.45}
                    className="mt-1 block font-medium text-white/90 drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
                  >
                    ENGINEERING COLLEGE
                  </TextEffect>
                </h2>
              )}
            </div>

            {presentsProgress > 0.01 && (
              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center select-none"
                style={{
                  opacity: presentsProgress,
                  transform: `translate3d(0, ${((1 - presentsProgress) * 28).toFixed(1)}px, 0) scale(${(
                    0.95 +
                    presentsProgress * 0.05
                  ).toFixed(3)})`,
                  filter:
                    presentsProgress < 0.99
                      ? `blur(${((1 - presentsProgress) * 5).toFixed(2)}px)`
                      : 'none',
                }}
              >
                <div
                  className="mb-4 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
                  style={{ width: `${(presentsProgress * 160).toFixed(0)}px` }}
                />
                <p className="font-sans text-3xl leading-none font-extrabold tracking-[0.06em] text-white uppercase drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)] sm:text-5xl md:text-6xl">
                  STUDENTS&apos; UNION
                </p>
                <p
                  className="mt-1 text-2xl leading-tight font-normal text-white/95 italic drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] sm:text-4xl md:text-5xl"
                  style={{
                    fontFamily:
                      '"Snell Roundhand", "Segoe Script", "Apple Chancery", "Brush Script MT", var(--font-display), cursive',
                  }}
                >
                  presents
                </p>
                <div
                  className="mt-4 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
                  style={{ width: `${(presentsProgress * 110).toFixed(0)}px` }}
                />
              </div>
            )}
          </div>
        </ButterflyStage>
      </div>
    </section>
  );
}

export default OpeningStage;
