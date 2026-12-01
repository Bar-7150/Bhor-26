'use client';

import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionStyle,
  type SpringOptions,
} from 'motion/react';

export type TiltProps = {
  children: React.ReactNode;
  className?: string;
  style?: MotionStyle;
  rotationFactor?: number;
  isRevese?: boolean;
  perspective?: number;
  sensitivity?: number;
  springOptions?: SpringOptions;
};

const DEFAULT_SPRING_OPTIONS: SpringOptions = {
  stiffness: 260,
  damping: 24,
  mass: 0.6,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function Tilt({
  children,
  className,
  style,
  rotationFactor = 15,
  isRevese = false,
  perspective = 1000,
  sensitivity = 1,
  springOptions = DEFAULT_SPRING_OPTIONS,
}: TiltProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, springOptions);
  const mouseYSpring = useSpring(y, springOptions);

  const rotateX = useTransform(
    mouseYSpring,
    [-0.5, 0.5],
    isRevese ? [rotationFactor, -rotationFactor] : [-rotationFactor, rotationFactor]
  );
  const rotateY = useTransform(
    mouseXSpring,
    [-0.5, 0.5],
    isRevese ? [-rotationFactor, rotationFactor] : [rotationFactor, -rotationFactor]
  );

  const transform = useMotionTemplate`perspective(${perspective}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

  const updateFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const width = rect.width || 1;
    const height = rect.height || 1;

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const xPos = clamp((mouseX / width - 0.5) * sensitivity, -0.5, 0.5);
    const yPos = clamp((mouseY / height - 0.5) * sensitivity, -0.5, 0.5);

    x.set(xPos);
    y.set(yPos);
  };

  const resetTilt = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div
      ref={containerRef}
      className={className}
      onPointerDown={updateFromPointer}
      onPointerMove={updateFromPointer}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
    >
      <motion.div
        className="h-full w-full"
        style={{
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'hidden',
          willChange: 'transform',
          ...style,
          transform,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
