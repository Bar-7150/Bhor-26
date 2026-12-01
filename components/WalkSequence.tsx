'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import styles from './WalkSequence.module.css';

const INTRO_SRC = 'https://res.cloudinary.com/jaboeclf/video/upload/q_auto,f_auto/v1796150305/bhor-26/videos/timeline-1.webm';
const LOOP_SRC = 'https://res.cloudinary.com/jaboeclf/video/upload/q_auto,f_auto/v1796150562/bhor-26/videos/timeline-2.webm';

/* Source video is 1920×1080; the stage crops it vertically to this band. */
const VIDEO_W = 1920;
const VIDEO_H = 1080;
const CROP_TOP = 50;
const CROP_BOTTOM = 990;

type Box = { x: number; y: number; w: number; h: number };

type Piece = {
  label: string;
  /** Hover / tap zone covering the whole figure (video px). */
  zone: Box;
  /** Collage patch placed over part of the figure (video px). */
  patch: Box;
  src: string;
  paper: string;
  ink: string;
  tilt: number;
  /** Slightly irregular cut-paper outline. */
  shape: string;
};

const PIECES: Piece[] = [
  {
    label: 'Bee',
    zone: { x: 40, y: 400, w: 390, h: 560 },
    patch: { x: 185, y: 395, w: 235, h: 165 },
    src: '/assets/collage/bee.webp',
    paper: '#cfeacd',
    ink: '#093818',
    tilt: -2,
    shape: 'polygon(0 2%, 100% 0, 99% 100%, 1% 97%)',
  },
  {
    label: 'Moth',
    zone: { x: 430, y: 280, w: 360, h: 680 },
    patch: { x: 495, y: 375, w: 235, h: 175 },
    src: '/assets/collage/moth.webp',
    paper: '#f5e6a6',
    ink: '#5c3700',
    tilt: 3,
    shape: 'polygon(2% 0, 100% 3%, 97% 100%, 0 98%)',
  },
  {
    label: 'Fish',
    zone: { x: 790, y: 230, w: 320, h: 730 },
    patch: { x: 805, y: 505, w: 245, h: 455 },
    src: '/assets/collage/fish-tail.webp',
    paper: '#fbd1b4',
    ink: '#7a0904',
    tilt: -1.5,
    shape: 'polygon(0 0, 96% 1%, 100% 34%, 97% 100%, 3% 99%, 0 62%)',
  },
  {
    label: 'Owl',
    zone: { x: 1110, y: 120, w: 330, h: 840 },
    patch: { x: 1200, y: 125, w: 185, h: 190 },
    src: '/assets/collage/owl-head.webp',
    paper: '#f4cfdf',
    ink: '#5c0d35',
    tilt: 2,
    shape: 'polygon(1% 1%, 100% 0, 98% 99%, 0 100%)',
  },
  {
    label: 'Rooster',
    zone: { x: 1440, y: 60, w: 440, h: 900 },
    patch: { x: 1545, y: 55, w: 205, h: 255 },
    src: '/assets/collage/rooster-head.webp',
    paper: '#c8ccfa',
    ink: '#0d1cc4',
    tilt: -2.5,
    shape: 'polygon(0 0, 100% 2%, 99% 100%, 2% 98%)',
  },
];

const pct = (b: Box): CSSProperties => ({
  left: `${(b.x / VIDEO_W) * 100}%`,
  top: `${(b.y / VIDEO_H) * 100}%`,
  width: `${(b.w / VIDEO_W) * 100}%`,
  height: `${(b.h / VIDEO_H) * 100}%`,
});

const cropHeight = CROP_BOTTOM - CROP_TOP;
const frameStyle: CSSProperties = {
  top: `${(-CROP_TOP / cropHeight) * 100}%`,
  height: `${(VIDEO_H / cropHeight) * 100}%`,
};

/**
 * Plays the intro walk (Timeline 1) once, hands off seamlessly to the
 * looping Timeline 2, then enables collage hover reveals on each figure.
 */
export default function WalkSequence() {
  const introRef = useRef<HTMLVideoElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<'intro' | 'loop'>('intro');
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const intro = introRef.current;
    const loop = loopRef.current;
    if (!intro || !loop) return;

    const handleCanPlay = () => {
      if (loop.preload !== 'auto') {
        loop.preload = 'auto';
        loop.load();
      }
    };

    const handleEnded = () => {
      loop.currentTime = 0;
      void loop.play().catch(() => {});
      setPhase('loop');
    };

    intro.addEventListener('canplay', handleCanPlay, { once: true });
    intro.addEventListener('ended', handleEnded);
    void intro.play().catch(() => {});
    return () => {
      intro.removeEventListener('canplay', handleCanPlay);
      intro.removeEventListener('ended', handleEnded);
    };
  }, []);

  const ready = phase === 'loop';

  return (
    <section className={styles.root} data-ready={ready || undefined} aria-labelledby="walk-title">
      <div className={styles.stage} style={{ aspectRatio: `${VIDEO_W} / ${cropHeight}` }}>
        <div className={styles.frame} style={frameStyle}>
          <video
            ref={loopRef}
            className={styles.video}
            src={LOOP_SRC}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            style={{ opacity: ready ? 1 : 0 }}
          />
          <video
            ref={introRef}
            className={styles.video}
            src={INTRO_SRC}
            muted
            autoPlay
            playsInline
            preload="auto"
            aria-hidden="true"
            style={{ opacity: ready ? 0 : 1 }}
          />

          {PIECES.map((p, i) => (
            <div
              key={p.label}
              className={styles.patch}
              data-active={active === i || undefined}
              aria-hidden="true"
              style={
                {
                  ...pct(p.patch),
                  '--paper': p.paper,
                  '--ink': p.ink,
                  '--tilt': `${p.tilt}deg`,
                  '--shape': p.shape,
                } as CSSProperties
              }
            >
              <div className={styles.paper}>
                <img src={p.src} alt="" draggable={false} />
              </div>
            </div>
          ))}

          {ready &&
            PIECES.map((p, i) => (
              <button
                key={p.label}
                type="button"
                className={styles.zone}
                style={pct(p.zone)}
                aria-label={`Reveal the ${p.label.toLowerCase()}`}
                aria-pressed={active === i}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setActive((a) => (a === i ? null : a))}
                onFocus={() => setActive(i)}
                onBlur={() => setActive((a) => (a === i ? null : a))}
                onClick={() => setActive((a) => (a === i ? null : i))}
              />
            ))}
        </div>
      </div>

      <div className={styles.copy}>
        <h1 id="walk-title" className={styles.title}>
          Every dawn begins
          <br />
          with a single step.
        </h1>
        <div className={styles.columns}>
          <p>Bhor gathers new writing from voices that are still finding their stride.</p>
          <p>Art, poetry and prose placed side by side, each one shaping the next.</p>
          <p>An archive that keeps walking forward, one issue at a time.</p>
        </div>
      </div>
    </section>
  );
}
