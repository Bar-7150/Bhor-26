'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';

const PALETTE_STEPS = 16;
const DOT_PALETTE = Array.from({ length: PALETTE_STEPS }, (_, idx) => {
  const mix = idx / (PALETTE_STEPS - 1);
  const red = Math.round(108 + mix * 74);
  const green = Math.round(138 + mix * 64);
  const blue = Math.round(218 + mix * 28);
  return `rgb(${red}, ${green}, ${blue})`;
});

const BAYER_8X8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
] as const;

const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    handle: '@bhor.kgec',
    href: '#social-instagram',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: 'Facebook',
    handle: 'KGEC Students’ Union',
    href: '#social-facebook',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M14.5 21v-8h2.7l.5-3.2h-3.2V7.8c0-.9.3-1.6 1.7-1.6h1.6V3.3c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.5H8.8V13h2.6v8h3.1Z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    handle: 'Bhor Sessions',
    href: '#social-youtube',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
        <path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: 'Email',
    handle: 'bhor@kgec.edu.in',
    href: 'mailto:bhor@kgec.edu.in',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    ),
  },
] as const;

export default function DitheredFooter() {
  const bandRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.7, active: false });
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [placeholderNotice, setPlaceholderNotice] = useState<string | null>(null);

  useEffect(() => {
    const band = bandRef.current;
    const canvas = canvasRef.current;
    if (!band || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let inView = false;
    let lastDraw = 0;
    let fontFamily = 'Georgia, serif';
    const buckets: number[][] = Array.from({ length: PALETTE_STEPS }, () => []);

    const resolveDisplayFont = () => {
      const sample = document.querySelector<HTMLElement>('#colophon .footer-brand-title');
      if (sample) {
        fontFamily = getComputedStyle(sample).fontFamily || 'Georgia, serif';
      }
    };

    const rebuildMask = () => {
      if (!maskCtx || width === 0 || height === 0) return;
      maskCanvas.width = Math.max(1, Math.floor(width));
      maskCanvas.height = Math.max(1, Math.floor(height));
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);

      // Fit massive display wordmark "Bhor ’26" flush near bottom edge
      const text = 'Bhor ’26';
      let fontSize = Math.min(height * 0.94, width * 0.24);
      maskCtx.font = `400 ${fontSize}px ${fontFamily}`;
      const measured = maskCtx.measureText(text).width;
      const maxTextWidth = width * 0.88;
      if (measured > maxTextWidth && measured > 0) {
        fontSize *= maxTextWidth / measured;
      }

      maskCtx.font = `400 ${fontSize}px ${fontFamily}`;
      maskCtx.fillStyle = '#000000';
      maskCtx.textBaseline = 'alphabetic';
      maskCtx.textAlign = 'center';

      const x = width * 0.5;
      const y = height + fontSize * 0.03;
      maskCtx.fillText(text, x, y);
    };

    const resize = () => {
      const rect = band.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      resolveDisplayFont();
      rebuildMask();
      draw(performance.now());
    };

    const draw = (now: number) => {
      if (width === 0 || height === 0) return;
      lastDraw = now;
      const t = now * 0.001;
      const pitch = width < 640 ? 4 : 5;
      const dotSize = width < 640 ? 2.6 : 3.2;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / pitch);
      const rows = Math.ceil(height / pitch);
      const ptr = pointerRef.current;
      const px = ptr.x * width;
      const py = ptr.y * height;
      const radiusSq = 180 * 180;

      for (let b = 0; b < PALETTE_STEPS; b++) {
        buckets[b].length = 0;
      }

      const colWaveA = new Float32Array(cols);
      for (let c = 0; c < cols; c++) {
        colWaveA[c] = Math.sin((c * pitch / width) * 7.5 + t * 0.55) * 0.08;
      }

      for (let r = 0; r < rows; r++) {
        const y = r * pitch;
        const ny = y / height;
        const baseGradient = Math.pow(Math.max(0, (ny - 0.04) / 0.96), 1.38);
        const bayerRow = BAYER_8X8[r & 7];
        const dy = y - py;
        const dySq = dy * dy;
        const checkPointer = ptr.active && dySq < radiusSq;

        for (let c = 0; c < cols; c++) {
          const x = c * pitch;
          const nx = x / width;

          const waveB = Math.cos(nx * 14.0 - t * 0.4 + ny * 3.0) * 0.05;
          const shimmer = Math.sin(c * 0.43 + r * 0.31 + t * 1.4) * 0.045;

          let hoverBoost = 0;
          if (checkPointer) {
            const dx = x - px;
            const distSq = dx * dx + dySq;
            if (distSq < radiusSq) {
              hoverBoost = (1 - distSq / radiusSq) * 0.32;
            }
          }

          const density = baseGradient + colWaveA[c] + waveB + shimmer + hoverBoost;
          const threshold = (bayerRow[c & 7] + 0.5) / 64;

          if (density > threshold) {
            const mix = Math.min(1, Math.max(0, ny * 0.85 + hoverBoost * 1.2));
            const bucketIdx = Math.min(PALETTE_STEPS - 1, (mix * (PALETTE_STEPS - 1) + 0.5) | 0);
            buckets[bucketIdx].push(x, y);
          }
        }
      }

      for (let b = 0; b < PALETTE_STEPS; b++) {
        const coords = buckets[b];
        if (coords.length === 0) continue;
        ctx.fillStyle = DOT_PALETTE[b];
        for (let i = 0; i < coords.length; i += 2) {
          ctx.fillRect(coords[i], coords[i + 1], dotSize, dotSize);
        }
      }

      // Carve monumental wordmark cleanly out of the animated dither dots
      if (maskCanvas.width > 0 && maskCanvas.height > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(maskCanvas, 0, 0, width, height);
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const sequencePaused = document.documentElement.dataset.motionPaused === 'true';
      if (!inView || document.hidden || reducedQuery.matches || sequencePaused) {
        rafId = 0;
        return;
      }
      if (now - lastDraw >= 32) {
        draw(now);
      }
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      const sequencePaused = document.documentElement.dataset.motionPaused === 'true';
      if (!rafId && inView && !reducedQuery.matches && !sequencePaused) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry?.isIntersecting ?? false;
        if (inView) {
          draw(performance.now());
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(band);

    const motionBtn = document.querySelector<HTMLButtonElement>('#motion-toggle');
    const handleMotionClick = () => {
      requestAnimationFrame(() => {
        draw(performance.now());
        startLoop();
      });
    };
    motionBtn?.addEventListener('click', handleMotionClick);

    const handlePreferenceChange = () => {
      draw(performance.now());
      startLoop();
    };
    reducedQuery.addEventListener('change', handlePreferenceChange);

    const ro = new ResizeObserver(resize);
    ro.observe(band);
    resize();

    void document.fonts?.ready.then(() => {
      resolveDisplayFont();
      rebuildMask();
      draw(performance.now());
    });

    return () => {
      observer.disconnect();
      ro.disconnect();
      motionBtn?.removeEventListener('click', handleMotionClick);
      reducedQuery.removeEventListener('change', handlePreferenceChange);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setStatusMessage('Please enter an email address first.');
      return;
    }
    setStatusMessage(`Updates noted for ${trimmed} (placeholder).`);
    setEmail('');
  };

  return (
    <footer id="colophon" className="footer-dither">
      {/* Smooth twilight gradient bridge from white #issue section into obsidian footer */}
      <div
        aria-hidden="true"
        className="h-20 w-full sm:h-28"
        style={{
          background:
            'linear-gradient(180deg, #ffffff 0%, #dce6f7 26%, #415896 58%, #131a2c 82%, #090a0e 100%)',
        }}
      />
      <div className="content-width pt-12 pb-10 sm:pt-16 sm:pb-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left column: Brand + Newsletter */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-5">
            <div>
              <a
                className="footer-brand-title inline-block no-underline"
                href="#top"
                aria-label="Bhor 2026, back to top"
              >
                <Image
                  src="/assets/bhor-logo-white.webp"
                  alt="ভোর ২০২৬ — Bhor 2026"
                  width={776}
                  height={428}
                  sizes="140px"
                  className="h-10 w-auto object-contain select-none sm:h-12"
                />
              </a>
              <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-[#aeb3bf]">
                A magazine of writing, visual art, and nocturnal stories from Kalyani Government Engineering College.
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-[#f0f0ec]">
                Get issue updates by email
              </p>
              <form
                onSubmit={handleSubscribe}
                className="mt-3 flex max-w-sm flex-wrap items-center gap-2.5 sm:flex-nowrap"
              >
                <label htmlFor="footer-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (statusMessage) setStatusMessage(null);
                  }}
                  placeholder="you@example.com"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-[#303443] bg-[#0d1018] px-3.5 text-sm text-[#f0f0ec] placeholder:text-[#6e7587] focus:border-[#a5b6e3] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 shrink-0 cursor-pointer rounded-lg bg-[#f0f0ec] px-4 text-sm font-medium text-[#090a0e] transition hover:bg-[#bed0f2]"
                >
                  Subscribe
                </button>
              </form>
              {statusMessage && (
                <p className="mt-2 text-xs text-[#a5b6e3]" role="status">
                  {statusMessage}
                </p>
              )}
            </div>
          </div>

          {/* Right columns: Navigation + Campus + Socials placeholder */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <nav aria-label="Magazine links">
              <h3 className="text-sm font-medium text-[#f0f0ec]">Magazine</h3>
              <ul className="mt-4 space-y-3 text-sm text-[#aeb3bf]">
                <li>
                  <a href="#issue" className="transition hover:text-[#f0f0ec]">
                    Current issue
                  </a>
                </li>
                <li>
                  <Link href="/read" className="transition hover:text-[#f0f0ec]">
                    Read online
                  </Link>
                </li>
                <li>
                  <Link href="/archive" className="transition hover:text-[#f0f0ec]">
                    Earlier editions
                  </Link>
                </li>
                <li>
                  <Link href="/issue" className="transition hover:text-[#f0f0ec]">
                    Reading sample
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Publication links">
              <h3 className="text-sm font-medium text-[#f0f0ec]">Publication</h3>
              <ul className="mt-4 space-y-3 text-sm text-[#aeb3bf]">
                <li>
                  <a href="#top" className="transition hover:text-[#f0f0ec]">
                    Bhor ’26 intro
                  </a>
                </li>
                <li>
                  <Link href="/archive" className="transition hover:text-[#f0f0ec]">
                    Edition archive
                  </Link>
                </li>
                <li>
                  <a href="#top" className="transition hover:text-[#f0f0ec]">
                    Back to top ↑
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    id="motion-toggle"
                    hidden
                    className="footer-motion-btn text-left text-sm text-[#aeb3bf] transition hover:text-[#f0f0ec]"
                  >
                    Pause motion
                  </button>
                </li>
              </ul>
            </nav>

            <nav aria-label="Social links" className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-[#f0f0ec]">Socials</h3>
                <span className="rounded-full border border-[#303443] px-2 py-0.5 text-[10px] tracking-wider text-[#8e97ad] uppercase">
                  Placeholder
                </span>
              </div>
              <ul className="mt-4 space-y-3 text-sm text-[#aeb3bf]">
                {SOCIAL_LINKS.map((item) => {
                  const isExternal = item.href.startsWith('mailto:');
                  return (
                    <li key={item.name}>
                      <a
                        href={item.href}
                        onClick={
                          isExternal
                            ? undefined
                            : (event) => {
                                event.preventDefault();
                                setPlaceholderNotice(`${item.name} (${item.handle}) link placeholder — update URL before launch.`);
                              }
                        }
                        title={`${item.name} · ${item.handle}`}
                        className="group inline-flex items-center gap-2.5 text-[#aeb3bf] no-underline transition hover:text-[#bed0f2]"
                      >
                        <span className="text-[#7c87a3] transition group-hover:text-[#bed0f2]">
                          {item.icon}
                        </span>
                        <span>{item.name}</span>
                        <span className="text-xs text-[#5d667c] transition group-hover:text-[#a5b6e3]">
                          ↗
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
              {placeholderNotice && (
                <p className="mt-3 text-xs leading-snug text-[#a5b6e3]" role="status">
                  {placeholderNotice}
                </p>
              )}
            </nav>
          </div>
        </div>
      </div>

      {/* Bottom animated dithered matrix + monumental cutout wordmark */}
      <div
        ref={bandRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: (e.clientX - rect.left) / Math.max(1, rect.width),
            y: (e.clientY - rect.top) / Math.max(1, rect.height),
            active: true,
          };
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
        }}
        className="relative h-[clamp(10.5rem,24vw,19.5rem)] w-full overflow-hidden select-none"
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </footer>
  );
}
