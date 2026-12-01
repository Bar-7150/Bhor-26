'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import ParticleText from './ParticleText';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const COLLECT_DURATION_MS = 13800;
const HOLD_BEFORE_FADE_MS = 200;
const CROSS_DISSOLVE_MS = 1000;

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
    let exitTimer: number | undefined;
    let finished = false;
    const start = performance.now();

    const step = (now: number) => {
      if (finished) return;

      const timeRatio = Math.min(1, (now - start) / COLLECT_DURATION_MS);
      // Gentle ease-in-out so particles slowly gather and settle cleanly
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
          onRevealRef.current();
          setIsExiting(true);
          exitTimer = window.setTimeout(() => {
            onCompleteRef.current();
          }, CROSS_DISSOLVE_MS);
        }, HOLD_BEFORE_FADE_MS);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      finished = true;
      cancelAnimationFrame(rafId);
      if (holdTimer) clearTimeout(holdTimer);
      if (exitTimer) clearTimeout(exitTimer);
    };
  }, [reducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Bhor 26"
      className={`fixed inset-0 z-50 bg-[#05060a] transition-opacity duration-[1000ms] ease-in-out ${
        isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 hidden items-center justify-center text-4xl text-white motion-reduce:flex"
        lang="bn"
      >
        ভোর ২৬
      </span>
      {!reducedMotion && (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <ParticleText
            text="ভোর ২৬"
            progress={rawProgress}
            centerYRatio={0.5}
            fontFamily='"Noto Serif Bengali", "Tiro Bangla", "Vrinda", serif'
            fontWeight={700}
            colors={['#ffffff', '#fafafa', '#e4e4e7', '#f4f4f5']}
            particleSize={1.85}
            particleGap={3}
            mouseControls={{ enabled: false }}
            friction={0.86}
            ease={0.028}
            autoFit
            scatterOut={false}
            ambientDust={false}
          />
        </div>
      )}
    </div>
  );
}

export default BhorPreloader;
