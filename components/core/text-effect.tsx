'use client';

import React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useTransform,
  type MotionValue,
  type TargetAndTransition,
  type Transition,
  type Variant,
  type Variants,
} from 'motion/react';
import { cn } from '@/lib/utils';

export type PresetType = 'blur' | 'fade-in-blur' | 'scale' | 'fade' | 'slide';
export type PerType = 'word' | 'char' | 'line';

export type TextEffectProps = {
  children: string;
  per?: PerType;
  as?: keyof React.JSX.IntrinsicElements;
  variants?: {
    container?: Variants;
    item?: Variants;
  };
  className?: string;
  preset?: PresetType;
  delay?: number;
  speedReveal?: number;
  speedSegment?: number;
  trigger?: boolean;
  onAnimationComplete?: () => void;
  onAnimationStart?: () => void;
  segmentWrapperClassName?: string;
  containerTransition?: Transition;
  segmentTransition?: Transition;
  style?: React.CSSProperties;
  progress?: MotionValue<number>;
  progressRange?: [number, number];
};

const defaultStaggerTimes: Record<PerType, number> = {
  char: 0.03,
  word: 0.05,
  line: 0.1,
};

const defaultContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
  exit: {
    transition: { staggerChildren: 0.05, staggerDirection: -1 },
  },
};

const defaultItemVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
  },
  exit: { opacity: 0 },
};

const presetVariants: Record<PresetType, { container: Variants; item: Variants }> = {
  blur: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, filter: 'blur(12px)' },
      visible: { opacity: 1, filter: 'blur(0px)' },
      exit: { opacity: 0, filter: 'blur(12px)' },
    },
  },
  'fade-in-blur': {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, y: 20, filter: 'blur(12px)' },
      visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
      exit: { opacity: 0, y: 20, filter: 'blur(12px)' },
    },
  },
  scale: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, scale: 0 },
      visible: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0 },
    },
  },
  fade: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0 },
      visible: { opacity: 1 },
      exit: { opacity: 0 },
    },
  },
  slide: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, y: 20 },
      visible: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 20 },
    },
  },
};

const AnimationComponent: React.FC<{
  segment: string;
  variants: Variants;
  per: PerType;
  segmentWrapperClassName?: string;
}> = React.memo(({ segment, variants, per, segmentWrapperClassName }) => {
  const content =
    per === 'line' ? (
      <motion.span variants={variants} className="block">
        {segment}
      </motion.span>
    ) : per === 'word' ? (
      <motion.span
        aria-hidden="true"
        variants={variants}
        className="inline-block whitespace-pre"
      >
        {segment}
      </motion.span>
    ) : (
      <motion.span className="inline-block whitespace-pre">
        {segment.split('').map((char, charIndex) => (
          <motion.span
            key={`char-${charIndex}`}
            aria-hidden="true"
            variants={variants}
            className="inline-block whitespace-pre"
          >
            {char}
          </motion.span>
        ))}
      </motion.span>
    );

  if (!segmentWrapperClassName) {
    return content;
  }

  const defaultWrapperClassName = per === 'line' ? 'block' : 'inline-block';

  return (
    <span className={cn(defaultWrapperClassName, segmentWrapperClassName)}>
      {content}
    </span>
  );
});

AnimationComponent.displayName = 'AnimationComponent';

const ScrollSegment: React.FC<{
  segment: string;
  progress: MotionValue<number>;
  start: number;
  end: number;
  preset: PresetType;
  per: PerType;
  segmentWrapperClassName?: string;
}> = React.memo(({ segment, progress, start, end, preset, per, segmentWrapperClassName }) => {
  const isWhitespace = /^\s+$/.test(segment);
  const safeEnd = Math.max(start + 0.001, end);
  const opacity = useTransform(progress, [start, safeEnd], [0, 1]);
  const y = useTransform(progress, [start, safeEnd], [16, 0]);
  const blur = useTransform(progress, [start, safeEnd], [10, 0]);
  const filter = useMotionTemplate`blur(${blur}px)`;
  const scale = useTransform(progress, [start, safeEnd], [0, 1]);

  if (isWhitespace && per !== 'line') {
    return <span className="inline-block whitespace-pre">{segment}</span>;
  }

  const motionStyle: Record<string, unknown> = { opacity };
  if (preset === 'fade-in-blur') {
    motionStyle.y = y;
    motionStyle.filter = filter;
  } else if (preset === 'blur') {
    motionStyle.filter = filter;
  } else if (preset === 'slide') {
    motionStyle.y = y;
  } else if (preset === 'scale') {
    motionStyle.scale = scale;
  }

  const content = (
    <motion.span
      aria-hidden={per !== 'line' ? 'true' : undefined}
      style={motionStyle as React.CSSProperties}
      className={
        per === 'line'
          ? 'block will-change-transform'
          : 'inline-block whitespace-pre will-change-transform'
      }
    >
      {segment}
    </motion.span>
  );

  if (!segmentWrapperClassName) {
    return content;
  }

  const defaultWrapperClassName = per === 'line' ? 'block' : 'inline-block';
  return (
    <span className={cn(defaultWrapperClassName, segmentWrapperClassName)}>
      {content}
    </span>
  );
});

ScrollSegment.displayName = 'ScrollSegment';

const splitText = (text: string, per: PerType) => {
  if (per === 'line') return text.split('\n');
  return text.split(/(\s+)/);
};

const hasTransition = (
  variant?: Variant
): variant is TargetAndTransition & { transition?: Transition } => {
  if (!variant) return false;
  return typeof variant === 'object' && 'transition' in variant;
};

const createVariantsWithTransition = (
  baseVariants: Variants,
  transition?: Transition & { exit?: Transition }
): Variants => {
  if (!transition) return baseVariants;

  const { exit: _exit, ...mainTransition } = transition;

  return {
    ...baseVariants,
    visible: {
      ...baseVariants.visible,
      transition: {
        ...(hasTransition(baseVariants.visible) ? baseVariants.visible.transition : {}),
        ...mainTransition,
      },
    },
    exit: {
      ...baseVariants.exit,
      transition: {
        ...(hasTransition(baseVariants.exit) ? baseVariants.exit.transition : {}),
        ...mainTransition,
        staggerDirection: -1,
      },
    },
  };
};

export function TextEffect({
  children,
  per = 'word',
  as = 'p',
  variants,
  className,
  preset = 'fade',
  delay = 0,
  speedReveal = 1,
  speedSegment = 1,
  trigger = true,
  onAnimationComplete,
  onAnimationStart,
  segmentWrapperClassName,
  containerTransition,
  segmentTransition,
  style,
  progress,
  progressRange,
}: TextEffectProps) {
  const segments = splitText(children, per);
  const MotionTag = motion[as as keyof typeof motion] as typeof motion.div;

  if (progress) {
    const [rangeStart, rangeEnd] = progressRange ?? [0, 1];
    const totalSpan = Math.max(0.01, rangeEnd - rangeStart);
    const isActiveSegment = (seg: string) => per === 'line' || !/^\s+$/.test(seg);
    const activeCount = Math.max(1, segments.filter(isActiveSegment).length);
    const wordWindow = totalSpan * Math.min(0.32, 3.2 / activeCount);
    const step = activeCount > 1 ? (totalSpan - wordWindow) / (activeCount - 1) : 0;
    let activeIdx = 0;

    return (
      <MotionTag className={className} style={style}>
        {per !== 'line' ? <span className="sr-only">{children}</span> : null}
        {segments.map((segment, index) => {
          const active = isActiveSegment(segment);
          const idx = active ? activeIdx++ : activeIdx;
          const start = rangeStart + idx * step;
          const end = activeCount === 1 ? rangeEnd : Math.min(rangeEnd, start + wordWindow);
          return (
            <ScrollSegment
              key={`${per}-${index}-${segment}`}
              segment={segment}
              progress={progress}
              start={start}
              end={end}
              preset={preset}
              per={per}
              segmentWrapperClassName={segmentWrapperClassName}
            />
          );
        })}
      </MotionTag>
    );
  }

  const baseVariants = preset
    ? presetVariants[preset]
    : { container: defaultContainerVariants, item: defaultItemVariants };

  const stagger = defaultStaggerTimes[per] / speedReveal;
  const baseDuration = 0.3 / speedSegment;

  const customStagger = hasTransition(variants?.container?.visible)
    ? variants.container.visible.transition?.staggerChildren
    : undefined;

  const customDelay = hasTransition(variants?.container?.visible)
    ? variants.container.visible.transition?.delayChildren
    : undefined;

  const computedVariants = {
    container: createVariantsWithTransition(variants?.container || baseVariants.container, {
      staggerChildren: customStagger ?? stagger,
      delayChildren: customDelay ?? delay,
      ...containerTransition,
      exit: {
        staggerChildren: customStagger ?? stagger,
        staggerDirection: -1,
      },
    }),
    item: createVariantsWithTransition(variants?.item || baseVariants.item, {
      duration: baseDuration,
      ...segmentTransition,
    }),
  };

  return (
    <AnimatePresence mode="popLayout">
      {trigger && (
        <MotionTag
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={computedVariants.container}
          className={className}
          onAnimationComplete={onAnimationComplete}
          onAnimationStart={onAnimationStart}
          style={style}
        >
          {per !== 'line' ? <span className="sr-only">{children}</span> : null}
          {segments.map((segment, index) => (
            <AnimationComponent
              key={`${per}-${index}-${segment}`}
              segment={segment}
              variants={computedVariants.item}
              per={per}
              segmentWrapperClassName={segmentWrapperClassName}
            />
          ))}
        </MotionTag>
      )}
    </AnimatePresence>
  );
}
