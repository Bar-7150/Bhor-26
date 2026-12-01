'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadOpeningAssets, OPENING_ASSETS } from '@/lib/opening-assets';
import { TextEffect } from './core/text-effect';
import BhorPreloader from './ui/BhorPreloader';
import ButterflyStage from './ui/ButterflyStage';
import CursorImageTrail from './ui/CursorImageTrail';
import DitheredPixelReveal from './ui/DitheredPixelReveal';

const HERO_TRAIL_IMAGES = [
  '/assets/bhor-orchid.webp',
  '/assets/bhor-bloom.webp',
  '/assets/bhor-gesture.webp',
  '/assets/bhor-fold.webp',
  '/assets/bloom-bud.webp',
  '/assets/bloom-opening.webp',
  '/assets/bloom-open.webp',
  '/assets/meadow-bg.webp',
] as const;

const NAV_LINKS = [
  { label: 'Read Bhor ’26', href: '/read' },
  { label: 'Current Issue', href: '#issue' },
  { label: 'Earlier Editions', href: '/archive' },
  { label: 'The Walk', href: '/walk' },
  { label: 'Reading Sample', href: '/issue' },
  { label: 'Colophon', href: '#colophon' },
] as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

let hasPlayedPreloaderInDocument = false;

export function OpeningStage() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const crestRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const presentsRef = useRef<HTMLDivElement>(null);
  const presentsTopLineRef = useRef<HTMLDivElement>(null);
  const presentsBottomLineRef = useRef<HTMLDivElement>(null);
  const dawnRef = useRef<HTMLDivElement>(null);

  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);
  const revealProgressRef = useRef(0);
  const butterflyColorRef = useRef(0);
  const raysOpacityRef = useRef(0.95);
  const revealWakeRef = useRef<(() => void) | null>(null);

  const [isPreloading, setIsPreloading] = useState<boolean>(() => !hasPlayedPreloaderInDocument);
  const [introActive, setIntroActive] = useState(() => hasPlayedPreloaderInDocument);
  const [assets, setAssets] = useState(() => hasPlayedPreloaderInDocument ? OPENING_ASSETS : null);
  const [assetProgress, setAssetProgress] = useState(0);
  const [showPresents, setShowPresents] = useState(false);
  const [showDawn, setShowDawn] = useState(false);
  const [stageVisible, setStageVisible] = useState(true);
  const [introVisible, setIntroVisible] = useState(true);
  const [navOpen, setNavOpen] = useState(false);

  const showPresentsRef = useRef(false);
  const showDawnRef = useRef(false);
  const stageVisibleRef = useRef(true);
  const introVisibleRef = useRef(true);

  const handleReveal = useCallback(() => setIntroActive(true), []);
  const handlePreloadComplete = useCallback(() => {
    hasPlayedPreloaderInDocument = true;
    setIsPreloading(false);
  }, []);

  useEffect(() => {
    if (!hasPlayedPreloaderInDocument) return loadOpeningAssets(setAssetProgress, setAssets);
  }, []);

  const registerRevealWake = useCallback((fn: (() => void) | null) => {
    revealWakeRef.current = fn;
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navOpen]);

  useEffect(() => {
    let rafId = 0;

    const applyProgress = (p: number) => {
      const revealProgress = smoothstep(0.04, 0.42, p);
      const butterflyColorProgress = smoothstep(0.36, 0.6, p);
      const introOpacity = 1 - smoothstep(0.02, 0.16, p);
      const presentsIn = smoothstep(0.4, 0.6, p);
      const whiteTransition = smoothstep(0.6, 0.99, p);
      const stageOpacity = 1 - smoothstep(0.75, 0.98, p);
      const presentsOpacity = presentsIn * stageOpacity;
      const raysOpacity = (0.95 - revealProgress * 0.38) * stageOpacity;

      revealProgressRef.current = revealProgress;
      butterflyColorRef.current = butterflyColorProgress;
      raysOpacityRef.current = raysOpacity;
      revealWakeRef.current?.();

      const nextShowPresents = presentsOpacity > 0.01;
      if (nextShowPresents !== showPresentsRef.current) {
        showPresentsRef.current = nextShowPresents;
        setShowPresents(nextShowPresents);
      }

      const nextShowDawn = whiteTransition > 0.002;
      if (nextShowDawn !== showDawnRef.current) {
        showDawnRef.current = nextShowDawn;
        setShowDawn(nextShowDawn);
      }

      const nextStageVisible = stageOpacity > 0.01;
      if (nextStageVisible !== stageVisibleRef.current) {
        stageVisibleRef.current = nextStageVisible;
        setStageVisible(nextStageVisible);
      }

      const nextIntroVisible = introOpacity > 0.05;
      if (nextIntroVisible !== introVisibleRef.current) {
        introVisibleRef.current = nextIntroVisible;
        setIntroVisible(nextIntroVisible);
      }

      if (trailRef.current) {
        trailRef.current.style.opacity = introOpacity.toFixed(3);
      }

      if (stageWrapperRef.current) {
        stageWrapperRef.current.style.opacity = stageOpacity.toFixed(3);
        stageWrapperRef.current.style.transform = `translate3d(0, ${(-whiteTransition * 28).toFixed(1)}px, 0) scale(${(
          1 +
          whiteTransition * 0.04
        ).toFixed(4)})`;
      }

      if (crestRef.current) {
        crestRef.current.style.opacity = introOpacity.toFixed(3);
        crestRef.current.style.transform = `translate3d(0, ${(-p * 24).toFixed(1)}px, 0)`;
        crestRef.current.style.pointerEvents = introOpacity < 0.1 ? 'none' : 'auto';
      }

      if (titleRef.current) {
        titleRef.current.style.opacity = introOpacity.toFixed(3);
        titleRef.current.style.transform = `translate3d(0, ${(-p * 36).toFixed(1)}px, 0)`;
        titleRef.current.style.pointerEvents = introOpacity < 0.1 ? 'none' : 'auto';
      }

      if (presentsRef.current) {
        presentsRef.current.style.opacity = presentsOpacity.toFixed(3);
        presentsRef.current.style.transform = `translate3d(0, ${((1 - presentsIn) * 28).toFixed(1)}px, 0) scale(${(
          0.95 +
          presentsIn * 0.05
        ).toFixed(3)})`;
      }
      if (presentsTopLineRef.current) {
        presentsTopLineRef.current.style.width = `${(presentsIn * 160).toFixed(0)}px`;
      }
      if (presentsBottomLineRef.current) {
        presentsBottomLineRef.current.style.width = `${(presentsIn * 110).toFixed(0)}px`;
      }

      if (dawnRef.current) {
        dawnRef.current.style.transform = `translate3d(0, ${(48 - whiteTransition * 102).toFixed(2)}%, 0)`;
      }
    };

    const tick = () => {
      rafId = 0;
      const diff = targetScrollRef.current - currentScrollRef.current;
      if (Math.abs(diff) > 0.0004) {
        currentScrollRef.current += diff * 0.14;
        applyProgress(currentScrollRef.current);
        rafId = requestAnimationFrame(tick);
      } else if (currentScrollRef.current !== targetScrollRef.current) {
        currentScrollRef.current = targetScrollRef.current;
        applyProgress(currentScrollRef.current);
      }
    };

    const updateTarget = () => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight);
      targetScrollRef.current = clamp01(-rect.top / maxScroll);
      if (!rafId && Math.abs(targetScrollRef.current - currentScrollRef.current) > 0.0001) {
        rafId = requestAnimationFrame(tick);
      }
    };

    updateTarget();
    applyProgress(currentScrollRef.current);
    window.addEventListener('scroll', updateTarget, { passive: true });
    window.addEventListener('resize', updateTarget, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTarget);
      window.removeEventListener('resize', updateTarget);
    };
  }, [assets]);

  return (
    <section
      ref={scrollContainerRef}
      aria-label="Kalyani Government Engineering College opening stage"
      className="relative h-[360vh] w-full bg-[#080a10] text-white"
    >
      {isPreloading && (
        <BhorPreloader
          assetProgress={assetProgress}
          ready={assets !== null}
          onReveal={handleReveal}
          onComplete={handlePreloadComplete}
        />
      )}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#080a10]">
        <div
          ref={stageWrapperRef}
          className="relative h-full w-full will-change-transform"
        >
          {assets && <ButterflyStage
          videoSources={assets.videos}
          count={8}
          flightSpeed={1}
          butterflyColorProgress={0}
          butterflyColorProgressRef={butterflyColorRef}
          mouseParallax
          dualRays
          active={introActive && stageVisible}
          backgroundLayer={
            <DitheredPixelReveal
              src={assets.meadow}
              revealProgress={0}
              revealProgressRef={revealProgressRef}
              registerWake={registerRevealWake}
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
            opacity: 0.95,
            opacityRef: raysOpacityRef,
          }}
        >
          <div className="relative flex h-screen items-center justify-center px-6 sm:px-12">
            {/* Mouse-pointer tracking image trail on the black hero screen */}
            <div ref={trailRef} className="pointer-events-none absolute inset-0 z-[4]">
              <CursorImageTrail
                images={HERO_TRAIL_IMAGES}
                active={introActive && introVisible && !navOpen}
              />
            </div>

            {/* Top-left hamburger navigation + KGEC crest & college name beside it */}
            <div
              ref={crestRef}
              className="absolute top-5 left-5 z-30 flex items-center gap-3 sm:top-8 sm:left-8 sm:gap-4"
            >
              <button
                type="button"
                aria-label={navOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={navOpen}
                onClick={() => setNavOpen((prev) => !prev)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a5b6e3]"
              >
                <span className="flex w-4 flex-col gap-[4.5px]" aria-hidden="true">
                  <span
                    className={`block h-[1.5px] w-full rounded-full bg-current transition-transform duration-200 ${
                      navOpen ? 'translate-y-[6px] rotate-45' : ''
                    }`}
                  />
                  <span
                    className={`block h-[1.5px] w-full rounded-full bg-current transition-opacity duration-200 ${
                      navOpen ? 'opacity-0' : 'opacity-100'
                    }`}
                  />
                  <span
                    className={`block h-[1.5px] w-full rounded-full bg-current transition-transform duration-200 ${
                      navOpen ? '-translate-y-[6px] -rotate-45' : ''
                    }`}
                  />
                </span>
              </button>

              <div className="flex items-center gap-2.5 select-none sm:gap-3.5">
                <Image
                  src={assets.logo}
                  alt="Kalyani Government Engineering College crest"
                  width={96}
                  height={96}
                  priority
                  className="h-10 w-10 shrink-0 object-contain drop-shadow-[0_0_20px_rgba(165,182,227,0.35)] sm:h-12 sm:w-12"
                />
                {introActive && (
                  <h2 className="font-sans text-[10px] leading-tight font-semibold tracking-[0.16em] text-white/90 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] sm:text-xs">
                    <TextEffect as="span" per="char" preset="fade" delay={0.08} className="block">
                      KALYANI GOVERNMENT
                    </TextEffect>
                    <TextEffect as="span" per="char" preset="fade" delay={0.35} className="mt-0.5 block text-white/75">
                      ENGINEERING COLLEGE
                    </TextEffect>
                  </h2>
                )}
              </div>
            </div>

            {/* Centered Editorial Font-Paired Lockup: KGEC Students' Union presents */}
            <div
              ref={titleRef}
              className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center select-none"
            >
              {introActive && (
                <>
                  <div className="mb-3 flex items-center gap-3 sm:mb-4 sm:gap-4">
                    <span
                      aria-hidden="true"
                      className="h-px w-8 bg-gradient-to-r from-transparent to-[#a5b6e3]/70 sm:w-12"
                    />
                    <TextEffect
                      as="span"
                      per="char"
                      preset="fade"
                      delay={0.05}
                      className="font-sans text-[11px] font-semibold tracking-[0.42em] text-[#b9c8ec] uppercase sm:text-xs"
                    >
                      KGEC
                    </TextEffect>
                    <span
                      aria-hidden="true"
                      className="h-px w-8 bg-gradient-to-l from-transparent to-[#a5b6e3]/70 sm:w-12"
                    />
                  </div>

                  <h1
                    className="text-5xl leading-[0.94] font-normal tracking-[-0.025em] text-white drop-shadow-[0_10px_36px_rgba(0,0,0,0.75)] sm:text-7xl md:text-8xl"
                    style={{ fontFamily: 'var(--font-display), Georgia, serif' }}
                  >
                    <TextEffect as="span" per="char" preset="fade" delay={0.14}>
                      Students’ Union
                    </TextEffect>
                  </h1>

                  <p
                    className="mt-2 text-2xl leading-tight font-normal tracking-[0.04em] text-[#d5e0f7] italic drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)] sm:mt-3 sm:text-3xl md:text-4xl"
                    style={{ fontFamily: 'var(--font-display), Georgia, serif' }}
                  >
                    <TextEffect as="span" per="char" preset="fade" delay={0.42}>
                      presents
                    </TextEffect>
                  </p>

                  <div
                    aria-hidden="true"
                    className="mt-5 h-px w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent sm:mt-6 sm:w-32"
                  />
                </>
              )}
            </div>

            {showPresents && (
              <div
                ref={presentsRef}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center select-none will-change-transform"
              >
                <div
                  ref={presentsTopLineRef}
                  className="mb-4 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
                  style={{ width: '0px' }}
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
                  ref={presentsBottomLineRef}
                  className="mt-4 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
                  style={{ width: '0px' }}
                />
              </div>
            )}
          </div>
          </ButterflyStage>}
        </div>

        {/* Hamburger Navigation Drawer */}
        {navOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setNavOpen(false)}
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
            />
            <nav
              aria-label="Primary navigation"
              className="fixed top-20 left-5 z-50 w-64 rounded-2xl border border-white/15 bg-[#0b0e17]/90 p-3 text-white shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:top-24 sm:left-8"
            >
              <ul className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setNavOpen(false)}
                      className="block rounded-xl px-3.5 py-2.5 text-sm font-medium tracking-wide text-white/85 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}

        {/* Concave black-to-white dawn transition */}
        {showDawn && (
          <div
            ref={dawnRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-[-8vw] left-[-8vw] z-30 h-[230vh] will-change-transform"
            style={{
              contain: 'layout style paint',
              transform: 'translate3d(0, 48%, 0)',
            }}
          >
            {/* Outer soft twilight-mist aura curving down in the center (concave U-valley) */}
            <svg
              viewBox="0 0 1440 1600"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              style={{ filter: 'blur(36px)' }}
            >
              <defs>
                <linearGradient id="bhor-dawn-aura" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#93afe8" stopOpacity="0.88" />
                  <stop offset="22%" stopColor="#355094" stopOpacity="0.62" />
                  <stop offset="52%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                </linearGradient>
              </defs>
              <path
                d="M-80,1720 L-80,140 C260,140 450,560 720,560 C990,560 1180,140 1520,140 L1520,1720 Z"
                fill="url(#bhor-dawn-aura)"
              />
            </svg>

            {/* Primary feathered white curtain with seamless concave central dip */}
            <svg
              viewBox="0 0 1440 1600"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              style={{ filter: 'blur(20px)' }}
            >
              <defs>
                <linearGradient id="bhor-dawn-white" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#d8e4fb" stopOpacity="0.95" />
                  <stop offset="18%" stopColor="#f4f7fe" stopOpacity="0.98" />
                  <stop offset="36%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                </linearGradient>
              </defs>
              <path
                d="M-80,1720 L-80,220 C260,220 450,640 720,640 C990,640 1180,220 1520,220 L1520,1720 Z"
                fill="url(#bhor-dawn-white)"
              />
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}

export default OpeningStage;
