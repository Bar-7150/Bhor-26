'use client';

import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import GlyphSwell from '@/components/ui/glyph-swell';
import { GlassButton, glassDockClass } from '@/components/ui/glass-button';
import { normalizeMagazinePages, type MagazinePage } from '@/lib/cloudinary';
import {
  computeFoldGeometry,
  getFlipArcPoint,
  polyToClipPath,
  type FlipCorner,
  type FlipDirection,
  type Point2D,
} from '@/lib/pageFlipGeometry';
import styles from './Book.module.css';

export interface BookProps {
  pages: readonly (string | MagazinePage)[];
  initialPage?: number;
  showTOC?: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  pdfUrl?: string;
  initialTheme?: 'dark' | 'light';
}

interface ActiveFlip {
  direction: FlipDirection;
  corner: FlipCorner;
  fromPage: number;
  toPage: number;
  /** For mobile single-page backward turn, we uncurl `toPage` from progress 1 -> 0 */
  singleReverse?: boolean;
}

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;
const FLIP_DURATION_MS = 680;
const SINGLE_FLIP_DURATION_MS = 560;

// Module-level tuples keep GlyphSwell canvas initialized across 60fps page turns
const GLYPH_COLORS_DARK: [string, string, string] = ['#090a0e', '#3a4a78', '#a5b6e3'];
const GLYPH_COLORS_LIGHT: [string, string, string] = ['#ffffff', '#94a0b8', '#243973'];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function normalizePageForMode(page: number, total: number, isSingle: boolean): number {
  const safe = clamp(Math.round(page), 1, Math.max(1, total));
  if (isSingle || safe <= 1) return safe;
  if (safe >= total && total % 2 === 0) return total;
  return safe % 2 === 0 ? safe : safe - 1;
}

function PageSheet({
  page,
  side,
  theme,
}: {
  page: MagazinePage;
  side: 'left' | 'right' | 'single';
  theme: 'dark' | 'light';
}) {
  const isDark = theme === 'dark';

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden select-none ${isDark ? 'bg-[#0d1019]' : 'bg-white'
        }`}
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <img
          src={page.imageUrl}
          alt={page.title}
          draggable={false}
          className="h-full w-full object-cover"
          decoding="async"
        />
      </div>

      {side !== 'single' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-8"
          style={
            side === 'left'
              ? {
                right: 0,
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.36) 100%)',
              }
              : {
                left: 0,
                background:
                  'linear-gradient(270deg, transparent 0%, rgba(0,0,0,0.36) 100%)',
              }
          }
        />
      )}
    </div>
  );
}

export function Book({
  pages: rawPages,
  initialPage = 1,
  onClose,
  title = 'Bhor ’26',
  subtitle = 'A magazine of writing and art',
  pdfUrl = '',
  initialTheme = 'light',
}: BookProps) {
  const pages = useMemo(() => normalizeMagazinePages(rawPages), [rawPages]);
  const totalPages = pages.length;
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const animRafRef = useRef<number>(0);
  const hoverRafRef = useRef<number>(0);

  const pointerDownRef = useRef<{
    x: number;
    y: number;
    moved: boolean;
    draggingFlip: boolean;
    direction: FlipDirection;
    corner: FlipCorner;
  } | null>(null);

  const [isSinglePage, setIsSinglePage] = useState(false);
  const [pageSize, setPageSize] = useState({ width: 420, height: 580 });
  const [currentPage, setCurrentPage] = useState(() => clamp(initialPage, 1, totalPages));
  const [pageInput, setPageInput] = useState(() => String(clamp(initialPage, 1, totalPages)));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [theme, setTheme] = useState<'dark' | 'light'>(initialTheme);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Active animated/dragged flip state and live pointer position in spread coords
  const [activeFlip, setActiveFlip] = useState<ActiveFlip | null>(null);
  const [foldPointer, setFoldPointer] = useState<Point2D | null>(null);

  // Subtle corner curl on hover
  const [hoverCurl, setHoverCurl] = useState<{
    direction: FlipDirection;
    corner: FlipCorner;
    pointer: Point2D;
  } | null>(null);
  const hoverTargetRef = useRef<{
    direction: FlipDirection;
    corner: FlipCorner;
    target: Point2D;
  } | null>(null);
  const hoverCurrentRef = useRef<Point2D | null>(null);

  const isDark = theme === 'dark';

  // Responsive mobile single-page vs desktop spread geometry
  useEffect(() => {
    const updateLayout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      setIsSinglePage(mobile);

      const availableWidth = vw - (mobile ? 28 : 112);
      const availableHeight = vh - (mobile ? 150 : 176);
      const aspect = 1241 / 1755;

      if (mobile) {
        let width = Math.min(availableWidth, availableHeight * aspect);
        let height = width / aspect;
        if (height > availableHeight) {
          height = availableHeight;
          width = height * aspect;
        }
        setPageSize({
          width: Math.max(240, Math.floor(width)),
          height: Math.max(330, Math.floor(height)),
        });
      } else {
        let singleWidth = Math.min(availableWidth / 2, availableHeight * aspect);
        let height = singleWidth / aspect;
        if (height > availableHeight) {
          height = availableHeight;
          singleWidth = height * aspect;
        }
        setPageSize({
          width: Math.max(280, Math.min(520, Math.floor(singleWidth))),
          height: Math.max(380, Math.min(710, Math.floor(height))),
        });
      }
    };

    updateLayout();
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, []);

  useEffect(() => {
    setCurrentPage((prev) => normalizePageForMode(prev, totalPages, isSinglePage));
  }, [isSinglePage, totalPages]);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  // Preload adjacent magazine pages from Cloudinary so flips render without delay
  useEffect(() => {
    for (let offset = -2; offset <= 5; offset++) {
      const target = pages[currentPage - 1 + offset];
      if (target?.imageUrl) {
        const preloadImg = new window.Image();
        preloadImg.decoding = 'async';
        preloadImg.src = target.imageUrl;
      }
    }
  }, [currentPage, pages]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animRafRef.current);
      cancelAnimationFrame(hoverRafRef.current);
    };
  }, []);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  const getPage = useCallback(
    (num: number): MagazinePage | null => {
      if (num < 1 || num > totalPages) return null;
      return pages[num - 1] ?? null;
    },
    [pages, totalPages]
  );

  const canGoPrev = currentPage > 1;
  const canGoNext = isSinglePage
    ? currentPage < totalPages
    : currentPage === 1
      ? totalPages > 1
      : currentPage < totalPages;

  // Smooth rAF animation from current progress (or 0) to 1 (complete) or 0 (cancel)
  const animateFlip = useCallback(
    (
      flip: ActiveFlip,
      startProgress = 0,
      targetProgress: 0 | 1 = 1
    ) => {
      cancelAnimationFrame(animRafRef.current);
      setHoverCurl(null);
      hoverTargetRef.current = null;
      setActiveFlip(flip);

      const duration =
        (isSinglePage ? SINGLE_FLIP_DURATION_MS : FLIP_DURATION_MS) *
        Math.max(0.25, Math.abs(targetProgress - startProgress));
      const startTime = performance.now();

      const step = (now: number) => {
        const rawT = clamp((now - startTime) / Math.max(120, duration), 0, 1);
        const progress = startProgress + (targetProgress - startProgress) * rawT;

        const arcProgress = flip.singleReverse ? 1 - progress : progress;
        const arcDir: FlipDirection = flip.singleReverse ? 'next' : flip.direction;
        const pt = getFlipArcPoint(
          arcProgress,
          pageSize.width,
          pageSize.height,
          arcDir,
          flip.corner
        );
        setFoldPointer(pt);

        if (rawT < 1) {
          animRafRef.current = requestAnimationFrame(step);
        } else {
          if (targetProgress === 1) {
            setCurrentPage(flip.toPage);
          }
          setActiveFlip(null);
          setFoldPointer(null);
        }
      };

      animRafRef.current = requestAnimationFrame(step);
    },
    [isSinglePage, pageSize.height, pageSize.width]
  );

  const flipTo = useCallback(
    (targetRaw: number, corner: FlipCorner = 'bottom') => {
      if (activeFlip) return;
      const normalized = normalizePageForMode(targetRaw, totalPages, isSinglePage);
      if (normalized === currentPage) return;

      const direction: FlipDirection = normalized > currentPage ? 'next' : 'prev';
      animateFlip({
        direction,
        corner,
        fromPage: currentPage,
        toPage: normalized,
        singleReverse: isSinglePage && direction === 'prev',
      });
    },
    [activeFlip, animateFlip, currentPage, isSinglePage, totalPages]
  );

  const flipNext = useCallback(
    (corner: FlipCorner = 'bottom') => {
      if (!canGoNext || activeFlip) return;
      const nextTarget = isSinglePage
        ? currentPage + 1
        : currentPage === 1
          ? 2
          : currentPage + 2;
      flipTo(nextTarget, corner);
    },
    [activeFlip, canGoNext, currentPage, flipTo, isSinglePage]
  );

  const flipPrev = useCallback(
    (corner: FlipCorner = 'bottom') => {
      if (!canGoPrev || activeFlip) return;
      const prevTarget = isSinglePage
        ? currentPage - 1
        : currentPage === 2
          ? 1
          : currentPage === totalPages && totalPages % 2 === 0
            ? totalPages - 2
            : currentPage - 2;
      flipTo(prevTarget, corner);
    },
    [activeFlip, canGoPrev, currentPage, flipTo, isSinglePage, totalPages]
  );

  const handleZoomIn = useCallback(() => {
    setZoom((z) => clamp(Number((z + ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => {
      const next = clamp(Number((z - ZOOM_STEP).toFixed(2)), MIN_ZOOM, MAX_ZOOM);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showNotice('Fullscreen is unavailable in this browser view.');
    }
  }, [showNotice]);

  const handleDownload = useCallback(() => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = 'bhor-26-magazine.pdf';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      showNotice('Starting magazine download…');
      return;
    }

    const activePage = getPage(currentPage);
    if (activePage) {
      const link = document.createElement('a');
      link.href = activePage.imageUrl;
      link.download = `bhor-26-page-${String(activePage.pageNumber).padStart(2, '0')}.webp`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showNotice('Saved current demo page (set NEXT_PUBLIC_MAGAZINE_PDF_URL for full PDF).');
    }
  }, [currentPage, getPage, pdfUrl, showNotice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        flipNext('bottom');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        flipPrev('bottom');
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleZoomReset();
      } else if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipNext, flipPrev, handleZoomIn, handleZoomOut, handleZoomReset, onClose]);

  const handlePageJumpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (Number.isFinite(parsed)) {
      flipTo(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  // Smoothly interpolate hover corner peel toward pointer target
  const driveHoverCurl = useCallback(
    (
      targetInfo: {
        direction: FlipDirection;
        corner: FlipCorner;
        target: Point2D;
      } | null
    ) => {
      hoverTargetRef.current = targetInfo;
      if (hoverRafRef.current) return;

      const tick = () => {
        hoverRafRef.current = 0;
        const info = hoverTargetRef.current;
        if (!info) {
          hoverCurrentRef.current = null;
          setHoverCurl(null);
          return;
        }

        const curr = hoverCurrentRef.current ?? {
          x: info.direction === 'next' ? pageSize.width : -pageSize.width,
          y: info.corner === 'bottom' ? pageSize.height : 0,
        };
        const nx = curr.x + (info.target.x - curr.x) * 0.22;
        const ny = curr.y + (info.target.y - curr.y) * 0.22;
        hoverCurrentRef.current = { x: nx, y: ny };
        setHoverCurl({
          direction: info.direction,
          corner: info.corner,
          pointer: { x: nx, y: ny },
        });

        if (Math.hypot(info.target.x - nx, info.target.y - ny) > 0.6) {
          hoverRafRef.current = requestAnimationFrame(tick);
        }
      };

      hoverRafRef.current = requestAnimationFrame(tick);
    },
    [pageSize.height, pageSize.width]
  );

  // Convert viewport client coordinates to spread coordinates [-W..W, 0..H]
  const clientToSpread = useCallback(
    (clientX: number, clientY: number): Point2D | null => {
      const el = bookContainerRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const localX = ((clientX - rect.left) / rect.width) * (isSinglePage ? pageSize.width : pageSize.width * 2);
      const localY = ((clientY - rect.top) / rect.height) * pageSize.height;
      return {
        x: isSinglePage ? localX : localX - pageSize.width,
        y: localY,
      };
    },
    [isSinglePage, pageSize.height, pageSize.width]
  );

  const handleBookPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activeFlip || zoom > 1 || pointerDownRef.current?.draggingFlip) return;
    const pt = clientToSpread(e.clientX, e.clientY);
    if (!pt) return;

    const w = pageSize.width;
    const h = pageSize.height;
    const inRightCorner =
      canGoNext &&
      pt.x >= w * 0.68 &&
      pt.x <= w + 16 &&
      (pt.y <= h * 0.3 || pt.y >= h * 0.7);
    const inLeftCorner =
      !isSinglePage &&
      canGoPrev &&
      pt.x <= -w * 0.68 &&
      pt.x >= -w - 16 &&
      (pt.y <= h * 0.3 || pt.y >= h * 0.7);

    if (inRightCorner) {
      const corner: FlipCorner = pt.y < h * 0.5 ? 'top' : 'bottom';
      const peelAmt = 46;
      driveHoverCurl({
        direction: 'next',
        corner,
        target: {
          x: w - peelAmt,
          y: corner === 'bottom' ? h - peelAmt * 0.68 : peelAmt * 0.68,
        },
      });
    } else if (inLeftCorner) {
      const corner: FlipCorner = pt.y < h * 0.5 ? 'top' : 'bottom';
      const peelAmt = 46;
      driveHoverCurl({
        direction: 'prev',
        corner,
        target: {
          x: -w + peelAmt,
          y: corner === 'bottom' ? h - peelAmt * 0.68 : peelAmt * 0.68,
        },
      });
    } else if (hoverTargetRef.current) {
      driveHoverCurl(null);
    }
  };

  const handleBookPointerLeave = () => {
    if (hoverTargetRef.current) driveHoverCurl(null);
  };

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-reader-ui]')) return;
    const corner: FlipCorner = e.clientY < window.innerHeight / 2 ? 'top' : 'bottom';
    const spreadPt = clientToSpread(e.clientX, e.clientY);
    const isRightHalf = e.clientX >= window.innerWidth / 2;
    const direction: FlipDirection = isRightHalf ? 'next' : 'prev';

    const nearInteractiveCorner =
      zoom <= 1 &&
      spreadPt &&
      ((direction === 'next' &&
        canGoNext &&
        spreadPt.x > pageSize.width * 0.45 &&
        spreadPt.x <= pageSize.width + 24) ||
        (direction === 'prev' &&
          !isSinglePage &&
          canGoPrev &&
          spreadPt.x < -pageSize.width * 0.45 &&
          spreadPt.x >= -pageSize.width - 24));

    pointerDownRef.current = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      draggingFlip: Boolean(nearInteractiveCorner),
      direction,
      corner,
    };
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const down = pointerDownRef.current;
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;

    if (Math.hypot(dx, dy) > 6) {
      down.moved = true;
    }

    if (zoom > 1) {
      down.x = e.clientX;
      down.y = e.clientY;
      setPan((prev) => ({
        x: clamp(prev.x + dx, -360, 360),
        y: clamp(prev.y + dy, -360, 360),
      }));
      return;
    }

    if (down.draggingFlip && down.moved) {
      const pt = clientToSpread(e.clientX, e.clientY);
      if (!pt) return;

      const target =
        down.direction === 'next'
          ? isSinglePage
            ? currentPage + 1
            : currentPage === 1
              ? 2
              : currentPage + 2
          : isSinglePage
            ? currentPage - 1
            : currentPage === 2
              ? 1
              : currentPage === totalPages && totalPages % 2 === 0
                ? totalPages - 2
                : currentPage - 2;

      const normalized = normalizePageForMode(target, totalPages, isSinglePage);
      if (!activeFlip) {
        setHoverCurl(null);
        hoverTargetRef.current = null;
        setActiveFlip({
          direction: down.direction,
          corner: down.corner,
          fromPage: currentPage,
          toPage: normalized,
        });
      }
      setFoldPointer(pt);
    }
  };

  const handleStagePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const down = pointerDownRef.current;
    if (!down) return;

    if (down.draggingFlip && down.moved && activeFlip && foldPointer) {
      const w = pageSize.width;
      const progress =
        activeFlip.direction === 'next'
          ? clamp((w - foldPointer.x) / (2 * w), 0, 1)
          : clamp((foldPointer.x + w) / (2 * w), 0, 1);

      animateFlip(activeFlip, progress, progress > 0.22 ? 1 : 0);
      pointerDownRef.current = null;
      return;
    }

    if (!down.moved && !(e.target as HTMLElement).closest('[data-reader-ui]')) {
      const corner: FlipCorner = e.clientY < window.innerHeight / 2 ? 'top' : 'bottom';
      if (e.clientX < window.innerWidth / 2) {
        flipPrev(corner);
      } else {
        flipNext(corner);
      }
      pointerDownRef.current = null;
    } else {
      pointerDownRef.current = null;
    }
  };

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-reader-ui]')) return;
    // PointerUp handles click-flip when not dragged; keep click clean to avoid double flips
    if (pointerDownRef.current?.moved) {
      pointerDownRef.current = null;
    }
  };

  // Compute current fold geometry (either from active animated/dragged flip or hover corner curl)
  const effectiveFold = useMemo(() => {
    const w = pageSize.width;
    const h = pageSize.height;

    if (activeFlip && foldPointer) {
      const dir: FlipDirection = activeFlip.singleReverse ? 'next' : activeFlip.direction;
      const geom = computeFoldGeometry(foldPointer, w, h, dir, activeFlip.corner);
      if (!geom) return null;
      return {
        mode: 'flip' as const,
        flip: activeFlip,
        geom,
      };
    }

    if (hoverCurl && !activeFlip) {
      const geom = computeFoldGeometry(
        hoverCurl.pointer,
        w,
        h,
        hoverCurl.direction,
        hoverCurl.corner
      );
      if (!geom) return null;

      const peekTarget =
        hoverCurl.direction === 'next'
          ? isSinglePage
            ? currentPage + 1
            : currentPage === 1
              ? 2
              : currentPage + 2
          : isSinglePage
            ? currentPage - 1
            : currentPage === 2
              ? 1
              : currentPage === totalPages && totalPages % 2 === 0
                ? totalPages - 2
                : currentPage - 2;

      return {
        mode: 'hover' as const,
        flip: {
          direction: hoverCurl.direction,
          corner: hoverCurl.corner,
          fromPage: currentPage,
          toPage: normalizePageForMode(peekTarget, totalPages, isSinglePage),
          singleReverse: false,
        } satisfies ActiveFlip,
        geom,
      };
    }

    return null;
  }, [activeFlip, currentPage, foldPointer, hoverCurl, isSinglePage, pageSize.height, pageSize.width, totalPages]);

  // Determine spread pages and stage centering offset (cover 1 and back cover 82 sit centered!)
  const renderModel = useMemo(() => {
    const w = pageSize.width;

    if (isSinglePage) {
      if (!effectiveFold) {
        return {
          shiftX: 0,
          underLeft: null as MagazinePage | null,
          underRight: getPage(currentPage),
          unpeeledPage: null as MagazinePage | null,
          backFacePage: null as MagazinePage | null,
        };
      }
      const { flip } = effectiveFold;
      if (flip.singleReverse) {
        // Uncurling previous page from left over current page
        return {
          shiftX: 0,
          underLeft: null,
          underRight: getPage(flip.fromPage),
          unpeeledPage: getPage(flip.toPage),
          backFacePage: getPage(flip.toPage),
        };
      }
      return {
        shiftX: 0,
        underLeft: null,
        underRight: getPage(flip.toPage),
        unpeeledPage: getPage(flip.fromPage),
        backFacePage: getPage(flip.toPage),
      };
    }

    // Desktop spread mode
    if (!effectiveFold) {
      if (currentPage === 1) {
        return {
          shiftX: -w * 0.5,
          underLeft: null,
          underRight: getPage(1),
          unpeeledPage: null,
          backFacePage: null,
        };
      }
      if (currentPage === totalPages && totalPages % 2 === 0) {
        return {
          shiftX: w * 0.5,
          underLeft: getPage(totalPages),
          underRight: null,
          unpeeledPage: null,
          backFacePage: null,
        };
      }
      return {
        shiftX: 0,
        underLeft: getPage(currentPage),
        underRight: getPage(currentPage + 1),
        unpeeledPage: null,
        backFacePage: null,
      };
    }

    const { flip, geom, mode } = effectiveFold;
    const isFlipNext = flip.direction === 'next';

    // Keep cover centered during hover peel; glide smoothly into spread during full flip
    const effectiveProgress = mode === 'hover' ? 0 : geom.progress;
    let shiftX = 0;
    if (flip.fromPage === 1 && isFlipNext) {
      shiftX = -w * 0.5 * (1 - effectiveProgress);
    } else if (flip.toPage === 1 && !isFlipNext) {
      shiftX = -w * 0.5 * effectiveProgress;
    } else if (flip.toPage === totalPages && totalPages % 2 === 0 && isFlipNext) {
      shiftX = w * 0.5 * effectiveProgress;
    } else if (flip.fromPage === totalPages && totalPages % 2 === 0 && !isFlipNext) {
      shiftX = w * 0.5 * (1 - effectiveProgress);
    }

    if (isFlipNext) {
      const fromLeft = flip.fromPage === 1 ? null : getPage(flip.fromPage);
      const fromRight = flip.fromPage === 1 ? getPage(1) : getPage(flip.fromPage + 1);
      const toLeft = getPage(flip.toPage);
      const toRight =
        flip.toPage === totalPages && totalPages % 2 === 0
          ? null
          : getPage(flip.toPage + 1);

      return {
        shiftX,
        underLeft: fromLeft,
        underRight: toRight,
        unpeeledPage: fromRight,
        backFacePage: toLeft,
      };
    }

    const fromLeft = getPage(flip.fromPage);
    const fromRight =
      flip.fromPage === totalPages && totalPages % 2 === 0
        ? null
        : getPage(flip.fromPage + 1);
    const toLeft = flip.toPage === 1 ? null : getPage(flip.toPage);
    const toRight = flip.toPage === 1 ? getPage(1) : getPage(flip.toPage + 1);

    return {
      shiftX,
      underLeft: toLeft,
      underRight: fromRight,
      unpeeledPage: fromLeft,
      backFacePage: toRight,
    };
  }, [currentPage, effectiveFold, getPage, isSinglePage, pageSize.width, totalPages]);

  const stageW = isSinglePage ? pageSize.width : pageSize.width * 2;
  const stageH = pageSize.height;
  const offsetX = isSinglePage ? 0 : -pageSize.width;

  const foldVisuals = useMemo(() => {
    if (!effectiveFold) return null;
    const { flip, geom } = effectiveFold;
    const w = pageSize.width;
    const h = pageSize.height;
    const isNextDir = flip.singleReverse ? true : flip.direction === 'next';

    const unpeeledClip = polyToClipPath(geom.unpeeledPoly, offsetX, 0, stageW, stageH);
    const foldedClip = polyToClipPath(geom.foldedPoly, offsetX, 0, stageW, stageH);

    // Position and rotation origin for the reflected back face inside the stage
    const anchorX = geom.pointer.x - offsetX;
    const anchorY = geom.pointer.y;
    const corner = flip.corner;

    const backPos = isNextDir
      ? {
        left: anchorX,
        top: corner === 'bottom' ? anchorY - h : anchorY,
        origin: corner === 'bottom' ? '0% 100%' : '0% 0%',
      }
      : {
        left: anchorX - w,
        top: corner === 'bottom' ? anchorY - h : anchorY,
        origin: corner === 'bottom' ? '100% 100%' : '100% 0%',
      };

    // Gradient angle aligned perpendicular to the fold crease
    const gradDeg = (geom.angleRad * 180) / Math.PI + 90;

    return {
      unpeeledClip,
      foldedClip,
      backPos,
      backRotationDeg: geom.backRotationDeg,
      gradDeg,
      isNextDir,
      progress: geom.progress,
    };
  }, [effectiveFold, offsetX, pageSize.height, pageSize.width, stageH, stageW]);

  return (
    <GlyphSwell
      colors={isDark ? GLYPH_COLORS_DARK : GLYPH_COLORS_LIGHT}
      className="h-screen w-full"
    >
      <div
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onClick={handleStageClick}
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden transition-colors duration-300 ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
          } ${isDark ? 'text-[#f0f0ec]' : 'text-[#090a0e]'}`}
      >
        {/* Soft vignette over GlyphSwell to frame the magazine spread */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at 50% 45%, rgba(41, 60, 112, 0.14) 0%, rgba(9, 10, 14, 0.12) 55%, rgba(9, 10, 14, 0.55) 100%)'
              : 'radial-gradient(ellipse at 50% 45%, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.04) 58%, rgba(235, 239, 248, 0.42) 100%)',
          }}
        />

        {/* Minimal Header */}
        <header
          data-reader-ui
          className="relative z-20 flex items-center justify-between px-4 pt-4 sm:px-8 sm:pt-5"
        >
          <div className="flex items-center gap-3">
            <Image
              src={isDark ? '/assets/bhor-logo-white.webp' : '/assets/bhor-logo-navy.webp'}
              alt={title}
              width={776}
              height={428}
              sizes="120px"
              className="h-7 w-auto object-contain select-none sm:h-9"
            />
            <span
              className={`hidden text-xs tracking-wide sm:inline ${isDark ? 'text-[#aeb3bf]' : 'text-[#555a66]'
                }`}
            >
              {subtitle}
            </span>
          </div>
        </header>

        {/* Subtle Left & Right Side Affordances (Desktop) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-y-0 left-0 z-10 hidden w-20 items-center justify-start pl-5 transition-opacity md:flex ${canGoPrev ? 'opacity-50' : 'opacity-15'
            }`}
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md ${isDark
              ? 'border-[#303443] bg-[#101421]/70 text-[#f0f0ec]'
              : 'border-[#c8c2b4] bg-[#f8f6f0]/80 text-[#090a0e]'
              }`}
          >
            ‹
          </span>
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-y-0 right-0 z-10 hidden w-20 items-center justify-end pr-5 transition-opacity md:flex ${canGoNext ? 'opacity-50' : 'opacity-15'
            }`}
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md ${isDark
              ? 'border-[#303443] bg-[#101421]/70 text-[#f0f0ec]'
              : 'border-[#c8c2b4] bg-[#f8f6f0]/80 text-[#090a0e]'
              }`}
          >
            ›
          </span>
        </div>

        {/* Flipbook Stage */}
        <div className="relative z-10 flex flex-1 items-center justify-center px-3 pb-20 sm:px-10 sm:pb-24">
          <div
            ref={bookContainerRef}
            onPointerMove={handleBookPointerMove}
            onPointerLeave={handleBookPointerLeave}
            className={`${styles.bookStage} relative`}
            style={{
              width: `${stageW}px`,
              height: `${stageH}px`,
              transform: `translate3d(${pan.x + renderModel.shiftX * zoom}px, ${pan.y}px, 0) scale(${zoom})`,
              transition: activeFlip ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {isSinglePage ? (
              /* Mobile Single-Page Portrait Flipbook */
              <div
                className={`relative h-full w-full overflow-hidden rounded-sm border shadow-[0_24px_60px_rgba(0,0,0,0.68)] ${isDark ? 'border-[#303443]' : 'border-[#c8c2b4]'
                  }`}
              >
                {renderModel.underRight && (
                  <PageSheet
                    page={renderModel.underRight}
                    side="single"
                    theme={theme}
                  />
                )}

                {foldVisuals && renderModel.unpeeledPage && (
                  <div
                    className={`${styles.turningLeaf} pointer-events-none absolute inset-0 z-20 overflow-hidden`}
                    style={{ clipPath: foldVisuals.unpeeledClip }}
                  >
                    <PageSheet
                      page={renderModel.unpeeledPage}
                      side="single"
                      theme={theme}
                    />
                  </div>
                )}

                {foldVisuals && renderModel.backFacePage && (
                  <div
                    className={`${styles.turningLeaf} pointer-events-none absolute inset-0 z-30 overflow-hidden`}
                    style={{
                      clipPath: foldVisuals.foldedClip,
                      opacity: foldVisuals.progress > 0.72 ? clamp((1 - foldVisuals.progress) / 0.28, 0, 1) : 1,
                    }}
                  >
                    <div
                      className="absolute"
                      style={{
                        width: `${pageSize.width}px`,
                        height: `${pageSize.height}px`,
                        left: `${foldVisuals.backPos.left}px`,
                        top: `${foldVisuals.backPos.top}px`,
                        transformOrigin: foldVisuals.backPos.origin,
                        transform: `rotate(${foldVisuals.backRotationDeg.toFixed(2)}deg)`,
                      }}
                    >
                      <PageSheet
                        page={renderModel.backFacePage}
                        side="single"
                        theme={theme}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.16) 14%, transparent 45%)',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Desktop Two-Page Spread Flipbook with Diagonal StPageFlip Curl */
              <div className="relative h-full w-full">
                {/* Left Static Page Slot */}
                {renderModel.underLeft && (
                  <div
                    className={`absolute top-0 left-0 h-full w-1/2 overflow-hidden rounded-l-sm border border-r-0 shadow-[0_28px_72px_rgba(0,0,0,0.65)] ${isDark ? 'border-[#303443]' : 'border-[#c8c2b4]'
                      }`}
                  >
                    <PageSheet
                      page={renderModel.underLeft}
                      side="left"
                      theme={theme}
                    />
                  </div>
                )}

                {/* Right Static Page Slot */}
                {renderModel.underRight && (
                  <div
                    className={`absolute top-0 right-0 h-full w-1/2 overflow-hidden rounded-r-sm border shadow-[0_28px_72px_rgba(0,0,0,0.65)] ${renderModel.underLeft ? 'border-l-0' : 'rounded-l-sm'
                      } ${isDark ? 'border-[#303443]' : 'border-[#c8c2b4]'}`}
                  >
                    <PageSheet
                      page={renderModel.underRight}
                      side={renderModel.underLeft ? 'right' : 'single'}
                      theme={theme}
                    />
                  </div>
                )}

                {/* Central Spine Seam (when spread is open) */}
                {renderModel.underLeft && renderModel.underRight && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-px -translate-x-1/2 bg-black/45"
                  />
                )}

                {/* Cast Shadow Under the Curling Diagonal Leaf */}
                {foldVisuals && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-15"
                    style={{
                      background: `linear-gradient(${foldVisuals.gradDeg.toFixed(1)}deg, rgba(0,0,0,0) 44%, rgba(0,0,0,${(
                        0.32 * Math.sin(foldVisuals.progress * Math.PI + 0.25)
                      ).toFixed(3)}) 50%, rgba(0,0,0,0) 56%)`,
                      opacity: foldVisuals.progress > 0.02 ? 1 : 0,
                    }}
                  />
                )}

                {/* Layer 2: Unpeeled Portion of the Turning Page */}
                {foldVisuals && renderModel.unpeeledPage && (
                  <div
                    className={`${styles.turningLeaf} pointer-events-none absolute inset-0 z-20 overflow-hidden`}
                    style={{ clipPath: foldVisuals.unpeeledClip }}
                  >
                    <div
                      className={`absolute top-0 h-full w-1/2 overflow-hidden border ${foldVisuals.isNextDir
                        ? 'right-0 rounded-r-sm border-l-0'
                        : 'left-0 rounded-l-sm border-r-0'
                        } ${isDark ? 'border-[#303443]' : 'border-[#c8c2b4]'}`}
                    >
                      <PageSheet
                        page={renderModel.unpeeledPage}
                        side={foldVisuals.isNextDir ? 'right' : 'left'}
                        theme={theme}
                      />
                    </div>
                  </div>
                )}

                {/* Layer 3: Folded-Back Leaf (Reverse Side of Turning Page) */}
                {foldVisuals && renderModel.backFacePage && (
                  <div
                    className={`${styles.turningLeaf} pointer-events-none absolute inset-0 z-30 overflow-hidden`}
                    style={{
                      clipPath: foldVisuals.foldedClip,
                      filter: 'drop-shadow(0 12px 24px rgba(0, 0, 0, 0.42))',
                    }}
                  >
                    <div
                      className={`absolute overflow-hidden border ${isDark ? 'border-[#303443]' : 'border-[#c8c2b4]'
                        }`}
                      style={{
                        width: `${pageSize.width}px`,
                        height: `${pageSize.height}px`,
                        left: `${foldVisuals.backPos.left}px`,
                        top: `${foldVisuals.backPos.top}px`,
                        transformOrigin: foldVisuals.backPos.origin,
                        transform: `rotate(${foldVisuals.backRotationDeg.toFixed(2)}deg)`,
                      }}
                    >
                      <PageSheet
                        page={renderModel.backFacePage}
                        side={foldVisuals.isNextDir ? 'left' : 'right'}
                        theme={theme}
                      />
                    </div>

                    {/* Curved Paper Fold Highlight & Crease Depth */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(${foldVisuals.gradDeg.toFixed(1)}deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.22) 18%, rgba(0,0,0,0.06) 55%, rgba(0,0,0,0.18) 100%)`,
                        mixBlendMode: 'soft-light',
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Transient Status Toast */}
        {notice && (
          <div
            data-reader-ui
            role="status"
            className={`fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-full border px-4 py-1.5 text-xs backdrop-blur-md ${isDark
              ? 'border-[#303443] bg-[#101421]/90 text-[#f0f0ec]'
              : 'border-[#c8c2b4] bg-[#f7f4ec]/95 text-[#090a0e]'
              }`}
          >
            {notice}
          </div>
        )}

        {/* Floating Apple Liquid Glass Pill Toolbar */}
        <div
          data-reader-ui
          className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 sm:bottom-6"
        >
          <div
            data-tone={isDark ? 'dark' : 'light'}
            className={`${glassDockClass} flex max-w-[calc(100vw-1rem)] items-center gap-1.5 overflow-x-auto px-2.5 py-2 sm:gap-2 sm:overflow-visible sm:px-3 sm:py-2 ${isDark ? 'text-[#f0f0ec]' : 'text-[#090a0e]'
              }`}
          >
            {/* Page Turn Cluster */}
            <div className="flex shrink-0 items-center gap-1.5">
              <GlassButton
                size="icon"
                tone={isDark ? 'dark' : 'light'}
                onClick={() => flipPrev('bottom')}
                data-site-sound="page"
                disabled={!canGoPrev}
                aria-label="Previous page"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </GlassButton>

              {/* Editable Page Counter Pill */}
              <form
                onSubmit={handlePageJumpSubmit}
                className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs backdrop-blur-md transition sm:h-9 sm:px-3 sm:text-sm ${isDark
                  ? 'border-white/12 bg-white/[0.06] text-[#aeb3bf] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'border-black/[0.07] bg-white/75 text-[#555a66] shadow-[0_2px_6px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]'
                  }`}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Current page number"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ''))}
                  onBlur={handlePageJumpSubmit}
                  className={`w-7 rounded-full px-1 py-0.5 text-center text-xs font-medium tabular-nums outline-none sm:w-8 sm:text-sm ${isDark
                    ? 'bg-white/12 text-[#f0f0ec] focus:ring-1 focus:ring-[#a5b6e3]'
                    : 'bg-black/[0.06] text-[#090a0e] focus:ring-1 focus:ring-[#243973]'
                    }`}
                />
                <span className="tabular-nums">/ {totalPages}</span>
              </form>

              <GlassButton
                size="icon"
                tone={isDark ? 'dark' : 'light'}
                onClick={() => flipNext('bottom')}
                data-site-sound="page"
                disabled={!canGoNext}
                aria-label="Next page"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </GlassButton>
            </div>

            {/* Divider */}
            <span className={`mx-0.5 h-5 w-px shrink-0 ${isDark ? 'bg-white/15' : 'bg-black/10'}`} />

            {/* Zoom Cluster */}
            <div className="flex shrink-0 items-center gap-1.5">
              <GlassButton
                size="icon"
                tone={isDark ? 'dark' : 'light'}
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="M8 11h6" />
                </svg>
              </GlassButton>

              <GlassButton
                size="sm"
                tone={isDark ? 'dark' : 'light'}
                onClick={handleZoomReset}
                title="Reset zoom to 100%"
                className="px-3 tabular-nums sm:px-3.5"
              >
                {Math.round(zoom * 100)}%
              </GlassButton>

              <GlassButton
                size="icon"
                tone={isDark ? 'dark' : 'light'}
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="M11 8v6" />
                  <path d="M8 11h6" />
                </svg>
              </GlassButton>
            </div>

            {/* Theme & Fullscreen Cluster */}
            <div className="flex shrink-0 items-center gap-1.5">
              <GlassButton
                size="icon"
                tone={isDark ? 'accent-dark' : 'accent-light'}
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                aria-label={isDark ? 'Switch to white reading theme' : 'Switch to dark reading theme'}
                title={isDark ? 'White reading mode' : 'Dark reading mode'}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              </GlassButton>

              <GlassButton
                size="icon"
                tone={isDark ? 'dark' : 'light'}
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                wrapClassName="hidden sm:inline-flex"
              >
                {isFullscreen ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                    <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                    <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                    <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 8V5a2 2 0 0 1 2-2h3" />
                    <path d="M16 3h3a2 2 0 0 1 2 2v3" />
                    <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
                    <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
                  </svg>
                )}
              </GlassButton>
            </div>

            {/* Divider */}
            <span className={`mx-0.5 h-5 w-px shrink-0 ${isDark ? 'bg-white/15' : 'bg-black/10'}`} />

            {/* Download & Close Cluster */}
            <div className="flex shrink-0 items-center gap-1.5">
              <GlassButton
                size="icon"
                tone={isDark ? 'dark' : 'light'}
                onClick={handleDownload}
                aria-label="Download magazine"
                title="Download"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" x2="12" y1="15" y2="3" />
                </svg>
              </GlassButton>

              <GlassButton
                size="icon"
                tone={isDark ? 'danger-dark' : 'danger-light'}
                onClick={onClose}
                aria-label="Close reader"
                title="Close"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </GlassButton>
            </div>
          </div>
        </div>
      </div>
    </GlyphSwell>
  );
}

export default Book;
