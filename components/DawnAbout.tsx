'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { TextEffect } from '@/components/core/text-effect';
import CursorImageTrail from '@/components/ui/CursorImageTrail';

const TRAIL_IMAGES = [
  '/assets/bhor-orchid.webp',
  '/assets/bhor-bloom.webp',
  '/assets/bhor-gesture.webp',
  '/assets/bhor-fold.webp',
  '/assets/bloom-bud.webp',
  '/assets/bloom-opening.webp',
  '/assets/bloom-open.webp',
  '/assets/meadow-bg.webp',
];

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export default function DawnAbout() {
  const reducedMotion = useReducedMotion();
  const [hasFinePointer, setHasFinePointer] = useState(false);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setHasFinePointer(pointer.matches);
    update();
    pointer.addEventListener('change', update);
    return () => pointer.removeEventListener('change', update);
  }, []);

  return (
    <section aria-label="About Bhor" className="dawn-about">
      {hasFinePointer && !reducedMotion && (
        <CursorImageTrail
          images={TRAIL_IMAGES}
          theme="light"
          requireFullView
          avoidRef={copyRef}
          avoidPadding={88}
          className="z-0"
        />
      )}
      <div ref={copyRef} className="dawn-about-copy">
        {reducedMotion ? (
          <>
            <div className="mb-4 flex items-center justify-center gap-3 sm:mb-5 sm:gap-4">
              <span aria-hidden="true" className="h-px w-8 bg-[#243973]/25 sm:w-12" />
              <span className="font-sans text-[10px] font-semibold tracking-[0.34em] text-[#243973]/65 uppercase sm:text-[11px]">
                KGEC Students’ Union · Annual Magazine
              </span>
              <span aria-hidden="true" className="h-px w-8 bg-[#243973]/25 sm:w-12" />
            </div>
            <h2>
              About <em className="italic">Bhor</em>
            </h2>
            <p>
              Bhor is the annual magazine of Kalyani Government Engineering College, published by the
              KGEC Students’ Union. It brings together student writing, visual art, and stories from campus.
            </p>
            <div aria-hidden="true" className="mx-auto mt-6 h-px w-16 bg-[#243973]/20 sm:mt-7 sm:w-20" />
          </>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: EASE_OUT_EXPO }}
              className="mb-4 flex items-center justify-center gap-3 sm:mb-5 sm:gap-4"
            >
              <span aria-hidden="true" className="h-px w-8 bg-[#243973]/25 sm:w-12" />
              <span className="font-sans text-[10px] font-semibold tracking-[0.34em] text-[#243973]/65 uppercase sm:text-[11px]">
                KGEC Students’ Union · Annual Magazine
              </span>
              <span aria-hidden="true" className="h-px w-8 bg-[#243973]/25 sm:w-12" />
            </motion.div>

            <TextEffect
              as="h2"
              per="char"
              preset="fade-in-blur"
              delay={0.22}
              speedReveal={0.9}
              speedSegment={0.65}
            >
              About Bhor
            </TextEffect>

            <motion.p
              initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.75, delay: 0.48, ease: EASE_OUT_EXPO }}
            >
              Bhor is the annual magazine of Kalyani Government Engineering College, published by the
              KGEC Students’ Union. It brings together student writing, visual art, and stories from campus.
            </motion.p>

            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.6, delay: 0.72, ease: EASE_OUT_EXPO }}
              className="mx-auto mt-6 h-px w-16 origin-center bg-[#243973]/20 sm:mt-7 sm:w-20"
            />
          </>
        )}
      </div>
    </section>
  );
}
