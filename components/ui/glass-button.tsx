"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import styles from "./glass-button.module.css";

const glassButtonVariants = cva("relative font-medium tracking-tight", {
  variants: {
    size: {
      default: "h-10 px-5 text-sm",
      sm: "h-8 px-3 text-xs sm:h-9 sm:px-3.5 sm:text-sm",
      lg: "h-12 px-7 text-base",
      icon: "h-8 w-8 sm:h-9 sm:w-9",
      "icon-lg": "h-12 w-12 sm:h-14 sm:w-14",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export type GlassTone =
  | "light"
  | "dark"
  | "accent-light"
  | "accent-dark"
  | "danger-light"
  | "danger-dark";

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof glassButtonVariants> {
  contentClassName?: string;
  wrapClassName?: string;
  tone?: GlassTone;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      className,
      contentClassName,
      wrapClassName,
      size,
      tone = "light",
      disabled,
      onPointerMove,
      children,
      ...props
    },
    ref
  ) => {
    const buttonRef = React.useRef<HTMLButtonElement | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLButtonElement | null) => {
        buttonRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      const el = buttonRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        el.style.setProperty("--mx", `${x.toFixed(1)}%`);
        el.style.setProperty("--my", `${y.toFixed(1)}%`);
      }
      onPointerMove?.(e);
    };

    return (
      <div
        className={cn(styles.glassWrap, wrapClassName)}
        data-disabled={disabled ? "true" : "false"}
      >
        <button
          ref={setRefs}
          type="button"
          disabled={disabled}
          data-tone={tone}
          onPointerMove={handlePointerMove}
          className={cn(
            styles.glassButton,
            glassButtonVariants({ size }),
            "focus-visible:ring-2 focus-visible:ring-[#a5b6e3] focus-visible:ring-offset-1",
            className
          )}
          {...props}
        >
          <span aria-hidden="true" className={styles.glassSheen} />
          <span aria-hidden="true" className={styles.glassGlint} />
          <span
            className={cn(
              "relative z-10 flex items-center justify-center",
              contentClassName
            )}
          >
            {children}
          </span>
        </button>
      </div>
    );
  }
);

GlassButton.displayName = "GlassButton";

export const glassDockClass = styles.glassDock;
export default GlassButton;
