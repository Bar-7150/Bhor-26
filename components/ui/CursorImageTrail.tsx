'use client';

import { useEffect, useRef } from 'react';

export interface CursorImageTrailProps {
  /** Image URLs cycled along the cursor path */
  images: readonly string[];
  /** Minimum pointer travel in CSS px before spawning the next image */
  threshold?: number;
  /** Minimum ms between consecutive spawns */
  minIntervalMs?: number;
  /** How long each trailed image stays visible in ms */
  durationMs?: number;
  /** Disable spawning when false (e.g. during preloader or when scrolled past) */
  active?: boolean;
  className?: string;
}

const POOL_SIZE = 12;

export function CursorImageTrail({
  images,
  threshold = 85,
  minIntervalMs = 45,
  durationMs = 1150,
  active = true,
  className = '',
}: CursorImageTrailProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || images.length === 0) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduced || !finePointer) return;

    let lastX = -9999;
    let lastY = -9999;
    let lastSpawnAt = 0;
    let poolIndex = 0;
    let imageIndex = 0;
    let zCounter = 1;

    const onPointerMove = (e: PointerEvent) => {
      if (!activeRef.current || e.pointerType !== 'mouse') return;

      const rect = container.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dist = Math.hypot(x - lastX, y - lastY);
      const now = performance.now();

      if (dist < threshold || now - lastSpawnAt < minIntervalMs) return;

      lastX = x;
      lastY = y;
      lastSpawnAt = now;

      const slot = slotRefs.current[poolIndex];
      const img = imgRefs.current[poolIndex];
      poolIndex = (poolIndex + 1) % POOL_SIZE;
      if (!slot || !img) return;

      const nextSrc = images[imageIndex % images.length];
      imageIndex += 1;
      if (img.getAttribute('src') !== nextSrc) {
        img.src = nextSrc;
      }

      const tilt = ((imageIndex % 2 === 0 ? 1 : -1) * (3 + ((imageIndex * 7) % 8))).toFixed(1);
      const driftX = (((imageIndex * 13) % 24) - 12).toFixed(1);
      const driftY = (14 + ((imageIndex * 5) % 16)).toFixed(1);

      zCounter += 1;
      slot.style.zIndex = String(zCounter);

      slot.getAnimations().forEach((anim) => anim.cancel());
      slot.animate(
        [
          {
            opacity: 0,
            transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(0.72) rotate(${tilt}deg)`,
          },
          {
            opacity: 0.92,
            transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(1) rotate(${tilt}deg)`,
            offset: 0.16,
          },
          {
            opacity: 0.85,
            transform: `translate3d(${x + Number(driftX) * 0.4}px, ${y + Number(driftY) * 0.3}px, 0) translate(-50%, -50%) scale(0.98) rotate(${tilt}deg)`,
            offset: 0.55,
          },
          {
            opacity: 0,
            transform: `translate3d(${x + Number(driftX)}px, ${y + Number(driftY)}px, 0) translate(-50%, -50%) scale(0.84) rotate(${tilt}deg)`,
          },
        ],
        {
          duration: durationMs,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        }
      );
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [images, threshold, minIntervalMs, durationMs]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`.trim()}
    >
      {Array.from({ length: POOL_SIZE }, (_, i) => (
        <div
          key={i}
          ref={(el) => {
            slotRefs.current[i] = el;
          }}
          style={{ opacity: 0 }}
          className="absolute top-0 left-0 aspect-[3/4] w-28 overflow-hidden rounded-lg border border-white/15 bg-[#0a0d16] shadow-[0_20px_50px_rgba(0,0,0,0.65)] will-change-transform sm:w-36 md:w-44"
        >
          <img
            ref={(el) => {
              imgRefs.current[i] = el;
            }}
            src={images[i % images.length]}
            alt=""
            decoding="async"
            loading="eager"
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>
      ))}
    </div>
  );
}

export default CursorImageTrail;
