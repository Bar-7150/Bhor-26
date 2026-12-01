'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './reader.module.css';

type Props = { pages: string[]; pdfUrl: string };

export default function Reader({ pages, pdfUrl }: Props) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const last = pages.length - 1;

  const go = useCallback((delta: number) => {
    setIndex((i) => Math.min(last, Math.max(0, i + delta)));
  }, [last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // Preload the next page.
  useEffect(() => {
    if (index < last) {
      const img = new Image();
      img.src = pages[index + 1];
    }
  }, [index, last, pages]);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Reader navigation">
        <Link href="/#issue">← Current issue</Link>
        <a href={pdfUrl} download>Download PDF</a>
      </nav>
      <div className={styles.stage} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={index}
          className={styles.sheet}
          src={pages[index]}
          alt={`Page ${index + 1} of ${pages.length}`}
        />
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous page">←</button>
        <p className={styles.counter} aria-live="polite">Page {index + 1} / {pages.length}</p>
        <button type="button" onClick={() => go(1)} disabled={index === last} aria-label="Next page">→</button>
      </div>
    </main>
  );
}
