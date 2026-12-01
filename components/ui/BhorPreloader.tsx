'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import ParticleText from './ParticleText';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const COLLECT_DURATION_MS = 3800;
const HOLD_BEFORE_BURST_MS = 850;
const BURST_LEAD_MS = 280;
const CROSS_DISSOLVE_MS = 950;

function subscribeToReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(REDUCED_MOTION_QUERY);
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const deferParticlesUntilHydration = () => true;

export interface BhorPreloaderProps {
  assetProgress: number;
  ready: boolean;
  onReveal: () => void;
  onComplete: () => void;
}

export function BhorPreloader({
  assetProgress,
  ready,
  onReveal,
  onComplete,
}: BhorPreloaderProps) {
  const [rawProgress, setRawProgress] = useState(0);
  const [isBursting, setIsBursting] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const readyRef = useRef(ready);
  readyRef.current = ready;
  const assetProgressRef = useRef(assetProgress);
  assetProgressRef.current = assetProgress;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    prefersReducedMotion,
    deferParticlesUntilHydration,
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' });

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!reducedMotion) return;
    if (ready) {
      onRevealRef.current();
      onCompleteRef.current();
    }
  }, [reducedMotion, ready]);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    let holdTimer: number | undefined;
    let burstTimer: number | undefined;
    let exitTimer: number | undefined;
    let finished = false;
    const start = performance.now();

    const step = (now: number) => {
      if (finished) return;

      const timeRatio = Math.min(1, (now - start) / COLLECT_DURATION_MS);
      // Gentle ease-in-out so particles slowly gather and settle cleanly into the logo
      const easedTime =
        timeRatio < 0.5
          ? 2 * timeRatio * timeRatio
          : 1 - Math.pow(-2 * timeRatio + 2, 2) / 2;

      // Cap at 0.94 until assets are ready, then allow full 1.0 collection
      const maxAllowed = readyRef.current ? 1 : Math.min(0.94, 0.4 + assetProgressRef.current * 0.54);
      const nextProgress = Math.min(easedTime, maxAllowed);
      setRawProgress(nextProgress);

      if (timeRatio < 1 || !readyRef.current || nextProgress < 0.999) {
        rafId = requestAnimationFrame(step);
      } else {
        finished = true;
        setRawProgress(1);
        holdTimer = window.setTimeout(() => {
          setIsBursting(true);
          burstTimer = window.setTimeout(() => {
            onRevealRef.current();
            setIsExiting(true);
            exitTimer = window.setTimeout(() => {
              onCompleteRef.current();
            }, CROSS_DISSOLVE_MS);
          }, BURST_LEAD_MS);
        }, HOLD_BEFORE_BURST_MS);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      finished = true;
      cancelAnimationFrame(rafId);
      if (holdTimer) clearTimeout(holdTimer);
      if (burstTimer) clearTimeout(burstTimer);
      if (exitTimer) clearTimeout(exitTimer);
    };
  }, [reducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Bhor 26"
      className={`fixed inset-0 z-50 bg-[#05060a] transition-opacity duration-[950ms] ease-out ${
        isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="absolute inset-0 hidden items-center justify-center motion-reduce:flex">
        <img
          src="/assets/bhor-logo-white.webp"
          alt="ভোর ২০২৬"
          width={776}
          height={428}
          className="h-auto w-[min(74vw,26rem)] object-contain"
        />
      </div>
      {!reducedMotion && (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <ParticleText
            text="ভোর ২০২৬"
            imageSrc="/assets/bhor-logo-white.webp"
            progress={rawProgress}
            centerYRatio={0.5}
            colors={['#ffffff', '#fafafa', '#e4e4e7', '#f4f4f5']}
            particleSize={1.85}
            particleGap={2}
            mouseControls={{ enabled: false }}
            friction={0.88}
            ease={0.025}
            autoFit
            scatterOut={isBursting || isExiting}
            ambientDust={false}
          />
        </div>
      )}
    </div>
  );
}

export default BhorPreloader;
