'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import ParticleText from './ParticleText';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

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
  const currentProgress = useRef(0);
  const onRevealRef = useRef(onReveal);
  const onCompleteRef = useRef(onComplete);
  onRevealRef.current = onReveal;
  onCompleteRef.current = onComplete;

  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    prefersReducedMotion,
    deferParticlesUntilHydration,
  );
  const target = ready ? 1 : assetProgress * 0.55;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' });

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const from = currentProgress.current;
    if (reducedMotion && ready) {
      onRevealRef.current();
      onCompleteRef.current();
      return;
    }
    if (reducedMotion) return;

    let rafId = 0;
    let holdTimer: number | undefined;
    let burstTimer: number | undefined;
    let exitTimer: number | undefined;

    const triggerHoldAndBurst = () => {
      // Hold once all particles settle into the logo, then burst outward and reveal stage
      holdTimer = window.setTimeout(() => {
        setIsBursting(true);
        burstTimer = window.setTimeout(() => {
          onRevealRef.current();
          setIsExiting(true);
          exitTimer = window.setTimeout(() => onCompleteRef.current(), 900);
        }, 280);
      }, 900);
    };

    if (from === target) {
      if (ready) triggerHoldAndBurst();
      return () => {
        if (holdTimer) clearTimeout(holdTimer);
        if (burstTimer) clearTimeout(burstTimer);
        if (exitTimer) clearTimeout(exitTimer);
      };
    }

    const start = performance.now();
    // Converge gradually so particles noticeably glide into the logo shape
    const duration = ready ? Math.max(2000, Math.round((1 - from) * 3200)) : 450;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-in-out when converging to 1, ease-out during incremental asset progress
      const eased = ready
        ? t < 0.5
          ? 2 * t * t
          : 1 - Math.pow(-2 * t + 2, 2) / 2
        : 1 - (1 - t) ** 2;

      currentProgress.current = from + (target - from) * eased;
      setRawProgress(currentProgress.current);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else if (ready) {
        triggerHoldAndBurst();
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer) clearTimeout(holdTimer);
      if (burstTimer) clearTimeout(burstTimer);
      if (exitTimer) clearTimeout(exitTimer);
    };
  }, [target, ready, reducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Bhor 26"
      className={`fixed inset-0 z-50 bg-[#05060a] transition-opacity duration-[900ms] ease-out ${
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
          />
        </div>
      )}
    </div>
  );
}

export default BhorPreloader;
