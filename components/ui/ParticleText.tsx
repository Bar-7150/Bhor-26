'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

export interface ParticleTextMouseControls {
  enabled?: boolean;
  radius?: number;
  strength?: number;
}

export interface ParticleTextProps {
  /** Text to construct out of interactive particles (supports Bengali/Unicode glyphs) */
  text?: string;
  /** Optional image URL (e.g., white/alpha logo) to sample particles from instead of text */
  imageSrc?: string;
  /** Assembly progress from 0 (scattered across full screen) to 1 (fully joined into text) */
  progress?: number;
  /** Vertical center ratio (0..1) where the assembled wordmark sits */
  centerYRatio?: number;
  /** Palette assigned across individual particles */
  colors?: string[];
  /** Size of each rendered particle dot in CSS pixels */
  particleSize?: number;
  /** Pixel sampling step; smaller values increase particle density */
  particleGap?: number;
  /** Font family used when sampling glyph pixels */
  fontFamily?: string;
  /** Base font size when autoFit is false */
  fontSize?: number;
  /** Font weight used to rasterize glyph strokes */
  fontWeight?: string | number;
  /** Pointer repulsion configuration */
  mouseControls?: ParticleTextMouseControls;
  /** Velocity damping factor (0 to 1) */
  friction?: number;
  /** Spring return speed toward current target position (0 to 1) */
  ease?: number;
  /** Automatically scale text size to fit container bounds */
  autoFit?: boolean;
  /** Trigger outward particle dispersion (used during preloader exit) */
  scatterOut?: boolean;
  /** Render ambient drifting/twinkling background dust (default true) */
  ambientDust?: boolean;
  /** Optional className */
  className?: string;
  /** Optional inline styles */
  style?: CSSProperties;
}

interface TextParticle {
  x: number;
  y: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  maxAlpha: number;
  alpha: number;
  appearAt: number;
  delay: number;
  phase: number;
  twistRad: number;
  swirlSign: number;
  swirlAmp: number;
  scatterVx: number;
  scatterVy: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const DEFAULT_COLORS = ['#ffffff', '#fafafa', '#e4e4e7', '#f4f4f5'];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function ParticleText({
  text = 'ভোর',
  imageSrc,
  progress = 1,
  centerYRatio = 0.48,
  colors = DEFAULT_COLORS,
  particleSize = 1.85,
  particleGap = 2,
  fontFamily = '"Noto Serif Bengali", "Tiro Bangla", "Vrinda", serif',
  fontSize = 210,
  fontWeight = 700,
  mouseControls = { enabled: true, radius: 135, strength: 4.5 },
  friction = 0.87,
  ease = 0.034,
  autoFit = true,
  scatterOut = false,
  ambientDust = true,
  className = '',
  style,
}: ParticleTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scatterRef = useRef(scatterOut);
  scatterRef.current = scatterOut;
  const ambientDustRef = useRef(ambientDust);
  ambientDustRef.current = ambientDust;

  const progressRef = useRef(clamp01(progress));
  progressRef.current = clamp01(progress);

  const propsRef = useRef({
    colors,
    particleSize,
    particleGap,
    centerYRatio,
    mouseControls,
    friction,
    ease,
  });
  propsRef.current = {
    colors,
    particleSize,
    particleGap,
    centerYRatio,
    mouseControls,
    friction,
    ease,
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    let textParticles: TextParticle[] = [];
    let dustParticles: DustParticle[] = [];
    let loadedImage: HTMLImageElement | null = null;
    let wasScattering = false;
    let centerX = 0;
    let centerY = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const buildParticles = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.round(rect.width));
      const height = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rasterize the logo image (or fallback text) centered at (width/2, height * centerYRatio)
      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      const octx = offscreen.getContext('2d');
      if (!octx) return;

      const cx = width / 2;
      const cy = height * propsRef.current.centerYRatio;
      centerX = cx;
      centerY = cy;

      octx.clearRect(0, 0, width, height);

      if (loadedImage && loadedImage.naturalWidth > 0 && loadedImage.naturalHeight > 0) {
        const imgAspect = loadedImage.naturalWidth / loadedImage.naturalHeight;
        const maxW = Math.min(width * 0.74, 560);
        const maxH = height * 0.36;
        let drawW = maxW;
        let drawH = drawW / imgAspect;
        if (drawH > maxH) {
          drawH = maxH;
          drawW = drawH * imgAspect;
        }
        const drawX = cx - drawW / 2;
        const drawY = cy - drawH / 2;
        octx.drawImage(loadedImage, drawX, drawY, drawW, drawH);
      } else {
        let fittedSize = fontSize;
        if (autoFit) {
          fittedSize = Math.min(height * 0.32, width * 0.27);
          octx.font = `${fontWeight} ${fittedSize}px ${fontFamily}`;
          const metrics = octx.measureText(text);
          if (metrics.width > width * 0.74 && metrics.width > 0) {
            fittedSize = fittedSize * ((width * 0.74) / metrics.width);
          }
          fittedSize = Math.max(84, fittedSize);
        }

        octx.fillStyle = '#ffffff';
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.font = `${fontWeight} ${fittedSize}px ${fontFamily}`;
        octx.fillText(text, cx, cy);
      }

      const imgData = octx.getImageData(0, 0, width, height).data;
      const step = Math.max(1, Math.round(propsRef.current.particleGap));
      const palette =
        propsRef.current.colors.length > 0 ? propsRef.current.colors : DEFAULT_COLORS;
      const baseSize = propsRef.current.particleSize;

      const sampleStrength = (idx: number) => {
        const alphaByte = imgData[idx + 3];
        if (alphaByte <= 70) return 0;
        const lum =
          0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
        return (alphaByte * lum) / 255;
      };

      const nextText: TextParticle[] = [];
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const strengthByte = sampleStrength((y * width + x) * 4);
          if (strengthByte > 70) {
            // Spawn from across the ENTIRE viewport (including outer edges)
            const edgePick = Math.random();
            let sx = Math.random() * width;
            let sy = Math.random() * height;
            if (edgePick < 0.35) {
              // Bias ~35% near outer frame so particles visibly sweep in from full screen
              const side = Math.floor(Math.random() * 4);
              if (side === 0) sy = Math.random() * height * 0.22;
              else if (side === 1) sy = height * (0.78 + Math.random() * 0.22);
              else if (side === 2) sx = Math.random() * width * 0.22;
              else sx = width * (0.78 + Math.random() * 0.22);
            }

            const delay = Math.random() * 0.38;
            const appearAt = Math.random() * 0.28;
            const maxHalfDiag = Math.max(1, Math.hypot(width * 0.5, height * 0.5));
            const radialFactor = Math.hypot(sx - cx, sy - cy) / maxHalfDiag;
            const twistRad = 1.65 + radialFactor * 1.15 + (Math.random() - 0.5) * 0.45;
            const phase = Math.random() * Math.PI * 2;
            const cosInit = Math.cos(twistRad);
            const sinInit = Math.sin(twistRad);
            const rxInit = sx - cx;
            const ryInit = sy - cy;
            const initX = cx + rxInit * cosInit - ryInit * sinInit;
            const initY = cy + rxInit * sinInit + ryInit * cosInit;
            const outAngle = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.65;
            const outSpeed = 2.6 + Math.random() * 7.2;

            nextText.push({
              x: initX,
              y: initY,
              startX: sx,
              startY: sy,
              originX: x,
              originY: y,
              vx: 0,
              vy: 0,
              size: baseSize * (0.7 + Math.random() * 0.55),
              color: palette[Math.floor(Math.random() * palette.length)],
              maxAlpha: Math.min(1, strengthByte / 255),
              alpha: 0,
              appearAt,
              delay,
              phase,
              twistRad,
              swirlSign: Math.random() < 0.5 ? -1 : 1,
              swirlAmp: 14 + Math.random() * 38,
              scatterVx: Math.cos(outAngle) * outSpeed,
              scatterVy: Math.sin(outAngle) * outSpeed,
            });
          }
        }
      }

      // Subtle ambient background dust motes across the black canvas
      const nextDust: DustParticle[] = [];
      const dustCount = Math.min(140, Math.round((width * height) / 14000));
      for (let i = 0; i < dustCount; i += 1) {
        nextDust.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18 - 0.06,
          size: 0.8 + Math.random() * 1.1,
          alpha: 0.08 + Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2,
        });
      }

      textParticles = nextText;
      dustParticles = nextDust;
    };

    const init = async () => {
      if (imageSrc) {
        try {
          const img = new Image();
          img.decoding = 'async';
          img.src = imageSrc;
          await new Promise<void>((resolve, reject) => {
            if (img.complete && img.naturalWidth > 0) {
              resolve();
              return;
            }
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Image load failed'));
          });
          if (!cancelled) loadedImage = img;
        } catch {
          // Fall back to font rendering if image fails to load
        }
      } else {
        try {
          await Promise.race([
            document.fonts
              .load(`${fontWeight} 120px ${fontFamily}`, text)
              .then(() => document.fonts.ready),
            new Promise((resolve) => setTimeout(resolve, 1400)),
          ]);
        } catch {
          // Fallback safely to system Bengali serif if FontFace fails
        }
      }
      if (!cancelled) {
        buildParticles();
      }
    };

    void init();

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver(() => {
      if (textParticles.length > 0) buildParticles();
    });
    resizeObserver.observe(container);

    const startTime = performance.now();

    const tick = (now: number) => {
      const rect = container.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const elapsedSec = (now - startTime) * 0.001;

      ctx.clearRect(0, 0, width, height);

      const { mouseControls: mc, friction: f, ease: k } = propsRef.current;
      const mouseEnabled = mc.enabled ?? true;
      const radius = mc.radius ?? 135;
      const strength = mc.strength ?? 4.5;
      const isScattering = scatterRef.current;
      const justBurst = isScattering && !wasScattering;
      wasScattering = isScattering;
      const prog = progressRef.current;

      // 1. Render subtle ambient background dust (when enabled)
      if (ambientDustRef.current) {
        for (let i = 0; i < dustParticles.length; i += 1) {
          const d = dustParticles[i];
          d.x = (d.x + d.vx + width) % width;
          d.y = (d.y + d.vy + height) % height;
          const fade = isScattering ? Math.max(0, 1 - prog * 0.2) * 0.35 : 1;
          const twinkle = 0.65 + 0.35 * Math.sin(elapsedSec * 1.4 + d.phase);
          ctx.globalAlpha = d.alpha * twinkle * fade;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Render full-screen converging logo particles
      for (let i = 0; i < textParticles.length; i += 1) {
        const p = textParticles[i];

        if (isScattering) {
          if (justBurst) {
            p.vx = p.scatterVx * 1.45;
            p.vy = p.scatterVy * 1.45;
            p.alpha = Math.min(1, p.alpha + 0.14);
          } else {
            p.vx += p.scatterVx * 0.04;
            p.vy += p.scatterVy * 0.04;
            p.vx *= 0.965;
            p.vy *= 0.965;
          }
          p.x += p.vx;
          p.y += p.vy;
          p.alpha = Math.max(0, p.alpha - 0.011);
        } else {
          // Continuous motion from frame 0: random appearance + flowing wave + spiral twist into logo
          const localT = clamp01((prog - p.delay) / Math.max(0.45, 0.96 - p.delay));
          const convergeT = 1 - Math.pow(1 - localT, 2.2);
          const motionT = clamp01(prog * 0.16 + convergeT * 0.84);

          const dxSpan = p.originX - p.startX;
          const dySpan = p.originY - p.startY;
          const spanLen = Math.hypot(dxSpan, dySpan) || 1;
          const perpX = -dySpan / spanLen;
          const perpY = dxSpan / spanLen;

          const baseX = p.startX + dxSpan * motionT;
          const baseY = p.startY + dySpan * motionT;

          // Cohesive spiral twist around logo center that unwinds cleanly as particles arrive
          const twistEnvelope = Math.pow(1 - motionT, 1.35);
          const flowOsc = Math.sin(elapsedSec * 0.95 + p.phase) * 0.08 * (1 - motionT);
          const theta = p.twistRad * twistEnvelope + flowOsc;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const rx = baseX - centerX;
          const ry = baseY - centerY;
          const twistedX = centerX + rx * cosT - ry * sinT;
          const twistedY = centerY + rx * sinT + ry * cosT;

          // Continuous undulating wave pattern along the inward flow
          const wave =
            Math.sin(motionT * Math.PI * 2 + p.phase + elapsedSec * 1.15) *
            p.swirlAmp *
            p.swirlSign *
            (1 - motionT);

          const targetX = twistedX + perpX * wave;
          const targetY = twistedY + perpY * wave;

          if (mouseEnabled && pointer.active && localT > 0.65) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            const maxDistSq = radius * radius;
            if (distSq < maxDistSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const force = ((radius - dist) / radius) * strength;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          // Smooth spring tracking toward the moving arrival target
          p.vx += (targetX - p.x) * k;
          p.vy += (targetY - p.y) * k;
          p.vx *= f;
          p.vy *= f;
          p.x += p.vx;
          p.y += p.vy;

          const appearT = clamp01((prog - p.appearAt) / 0.22);
          const targetAlpha = p.maxAlpha * appearT * (0.35 + 0.65 * motionT);
          p.alpha += (targetAlpha - p.alpha) * 0.12;
        }

        if (p.alpha <= 0.01) continue;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [text, imageSrc, fontFamily, fontSize, fontWeight, autoFit]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${className}`.trim()}
      style={style}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-label={text} />
    </div>
  );
}

export default ParticleText;
