'use client';

import { useEffect, useRef } from 'react';

export interface ParticleDissolveTransitionProps {
  /** Normalized dissolve progression (0 = hidden, 0.4..0.7 = peak dust swarm, 1 = dispersed) */
  progress: number;
  className?: string;
}

interface DustParticle {
  /** Base normalized screen position (centered denser cloud + ambient scatter) */
  bx: number;
  by: number;
  /** Outward velocity angle and burst strength */
  angle: number;
  speed: number;
  /** Depth layer (0.3 .. 1.0) */
  depth: number;
  /** Particle square/dot radius in CSS px */
  size: number;
  /** RGB palette color */
  rgb: readonly [number, number, number];
  /** Phase offset for curl swirl & twinkle */
  phase: number;
  /** Stagger window inside dissolve [0..1] */
  birth: number;
}

const PALETTE: readonly (readonly [number, number, number])[] = [
  [104, 212, 188], // luminous meadow teal
  [168, 224, 148], // warm chartreuse sage
  [214, 194, 118], // muted golden pollen
  [146, 178, 240], // bhor twilight blue
  [234, 240, 248], // soft dust white
  [78, 128, 142],  // deep spruce cyan
];

// Deterministic PRNG so layout is uniform across mounts with no hydration jitter
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildParticles(count: number): DustParticle[] {
  const rand = mulberry32(20260726);
  const items: DustParticle[] = [];

  for (let i = 0; i < count; i++) {
    // Cluster ~68% near the center band like an evaporating typography/meadow silhouette
    const inCore = i < count * 0.68;
    const gx = (rand() + rand() + rand()) / 3; // bell-shaped around 0.5
    const gy = (rand() + rand() + rand()) / 3;

    const bx = inCore ? 0.14 + gx * 0.72 : rand();
    const by = inCore ? 0.24 + gy * 0.58 : rand();

    const dx = bx - 0.5;
    const dy = by - 0.52;
    const baseAngle = Math.atan2(dy, dx);
    const angle = baseAngle + (rand() - 0.5) * 1.4;

    items.push({
      bx,
      by,
      angle,
      speed: (inCore ? 0.14 : 0.22) + rand() * 0.34,
      depth: 0.35 + rand() * 0.65,
      size: inCore ? 0.95 + rand() * 1.65 : 0.7 + rand() * 1.25,
      rgb: PALETTE[Math.floor(rand() * PALETTE.length)] ?? PALETTE[0],
      phase: rand() * Math.PI * 2,
      birth: rand() * 0.24,
    });
  }

  return items;
}

export function ParticleDissolveTransition({
  progress,
  className = '',
}: ParticleDissolveTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const particlesRef = useRef<DustParticle[] | null>(null);
  if (!particlesRef.current) {
    particlesRef.current = buildParticles(1650);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    const renderFrame = (nowMs: number) => {
      const p = Math.min(1, Math.max(0, progressRef.current));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (p <= 0.005 || p >= 0.995) {
        return;
      }

      const t = nowMs * 0.001;
      const particles = particlesRef.current ?? [];
      // Smooth envelope: erupts smoothly at p=0.05..0.38, swirls densely, clears cleanly toward p=0.98
      const envelope =
        Math.sin(Math.min(1, p / 0.42) * (Math.PI / 2)) *
        Math.pow(1 - Math.max(0, (p - 0.56) / 0.44), 1.35);

      if (envelope <= 0.005) return;

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const localP = Math.max(0, Math.min(1, (p - pt.birth) / (1 - pt.birth)));
        if (localP <= 0.001) continue;

        // Curl-like organic drift & radial wind dispersion
        const burst = localP * localP * pt.speed * Math.min(width, height) * 0.65;
        const swirlX = Math.sin(pt.by * 9.0 + t * 1.15 + pt.phase) * (24 + localP * 58) * pt.depth;
        const swirlY =
          Math.cos(pt.bx * 8.0 - t * 0.95 + pt.phase) * (20 + localP * 48) * pt.depth -
          localP * 32 * pt.depth;

        const x = pt.bx * width + Math.cos(pt.angle) * burst + swirlX;
        const y = pt.by * height + Math.sin(pt.angle) * burst + swirlY;

        if (x < -4 || x > width + 4 || y < -4 || y > height + 4) continue;

        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.8 + pt.phase * 3.1);
        const alpha = Math.min(1, envelope * pt.depth * twinkle * 0.92);
        if (alpha <= 0.015) continue;

        const [r, g, b] = pt.rgb;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        const s = pt.size * (0.85 + localP * 0.45);
        ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
      }
    };

    const tick = (nowMs: number) => {
      const p = progressRef.current;
      renderFrame(nowMs);
      if (!reducedMotion && p > 0.005 && p < 0.995) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const handleScrollOrWake = () => {
      const p = progressRef.current;
      renderFrame(performance.now());
      if (!reducedMotion && !rafId && p > 0.005 && p < 0.995) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    handleScrollOrWake();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', handleScrollOrWake, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScrollOrWake);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-30 h-full w-full ${className}`}
      style={{
        opacity: progress > 0.005 && progress < 0.995 ? 1 : 0,
      }}
    />
  );
}

export default ParticleDissolveTransition;
