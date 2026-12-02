'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { TextEffect } from '@/components/core/text-effect';
import CursorImageTrail from '@/components/ui/CursorImageTrail';
import { ESPEKTRO_TRAIL_IMAGES } from '@/lib/cloudinary';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

function shuffleImages(list: readonly string[]): string[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function DawnAbout() {
  const reducedMotion = useReducedMotion();
  const [hasFinePointer, setHasFinePointer] = useState(false);
  const [trailImages, setTrailImages] = useState<string[]>(() => [...ESPEKTRO_TRAIL_IMAGES]);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTrailImages(shuffleImages(ESPEKTRO_TRAIL_IMAGES));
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
          images={trailImages}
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
            <h2>
              About <em className="italic">Bhor</em>
            </h2>
            <p>
              Bhor is the annual magazine of Kalyani Government Engineering College, published by the
              KGEC Students’ Union. It brings together student writing, visual art, and stories from campus.
            </p>
            <div aria-hidden="true" className="mx-auto mt-6 flex items-center justify-center gap-2 opacity-80 select-none sm:mt-7">
              <Image
                src="/assets/about-ornament.webp"
                alt=""
                width={701}
                height={276}
                style={{ imageRendering: 'pixelated' }}
                className="h-auto w-20 sm:w-24"
              />
              <Image
                src="/assets/about-ornament.webp"
                alt=""
                width={701}
                height={276}
                style={{ imageRendering: 'pixelated' }}
                className="h-auto w-20 -scale-x-100 sm:w-24"
              />
            </div>
          </>
        ) : (
          <>
            <TextEffect
              as="h2"
              per="char"
              preset="fade-in-blur"
              delay={0.12}
              speedReveal={0.9}
              speedSegment={0.65}
            >
              About Bhor
            </TextEffect>

            <motion.p
              initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.75, delay: 0.38, ease: EASE_OUT_EXPO }}
            >
              Bhor is the annual magazine of Kalyani Government Engineering College, published by the
              KGEC Students’ Union. It brings together student writing, visual art, and stories from campus.
            </motion.p>

            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, y: 8, scale: 0.92 }}
              animate={{ opacity: 0.85, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.62, ease: EASE_OUT_EXPO }}
              className="mx-auto mt-6 flex items-center justify-center gap-2 select-none sm:mt-7"
            >
              <Image
                src="/assets/about-ornament.webp"
                alt=""
                width={701}
                height={276}
                style={{ imageRendering: 'pixelated' }}
                className="h-auto w-20 sm:w-24"
              />
              <Image
                src="/assets/about-ornament.webp"
                alt=""
                width={701}
                height={276}
                style={{ imageRendering: 'pixelated' }}
                className="h-auto w-20 -scale-x-100 sm:w-24"
              />
            </motion.div>
          </>
        )}
      </div>
    </section>
  );
}
