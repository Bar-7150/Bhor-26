export interface MagazinePage {
  pageNumber: number;
  title: string;
  section: string;
  caption: string;
  imageUrl: string;
  isCover?: boolean;
  isBackCover?: boolean;
  isDemo: boolean;
}

const DEMO_IMAGES = [
  {
    src: '/assets/bhor-orchid.webp',
    title: 'Cover Study',
    section: 'Edition I',
    caption: 'Nocturnal orchid study for Bhor ’26.',
  },
  {
    src: '/assets/bloom-bud.webp',
    title: 'Before the Light',
    section: 'Opening',
    caption: 'Closed bud before the first morning reflection.',
  },
  {
    src: '/assets/bloom-opening.webp',
    title: 'The Seam Parting',
    section: 'Essays',
    caption: 'Petals loosening into dawn blue.',
  },
  {
    src: '/assets/bloom-open.webp',
    title: 'Full Bloom',
    section: 'Visual Art',
    caption: 'Blue flower opened across the dark study.',
  },
  {
    src: '/assets/bhor-bloom.webp',
    title: 'Three Stages',
    section: 'Folio',
    caption: 'Sequence from closed bud to full bloom.',
  },
  {
    src: '/assets/bhor-gesture.webp',
    title: 'Point Cloud Study',
    section: 'Poetry',
    caption: 'Hands reaching across a field of silver points.',
  },
  {
    src: '/assets/bhor-fold.webp',
    title: 'Folded Light Study',
    section: 'Archive',
    caption: 'An indigo line of light tracing folded paper.',
  },
  {
    src: '/assets/meadow-bg.jpg',
    title: 'Dithered Garden',
    section: 'Field Notes',
    caption: 'Meadow study awakened in color.',
  },
] as const;

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
const MAGAZINE_FOLDER =
  process.env.NEXT_PUBLIC_CLOUDINARY_MAGAZINE_FOLDER?.trim() || 'bhor-26/issue-01';
const PAGE_PREFIX = process.env.NEXT_PUBLIC_CLOUDINARY_PAGE_PREFIX?.trim() || 'page-';
const PAGE_FORMAT = process.env.NEXT_PUBLIC_CLOUDINARY_PAGE_FORMAT?.trim() || 'webp';

const base = `https://res.cloudinary.com/${encodeURIComponent(CLOUD_NAME)}/image/upload`;
const pageName = (page: number) => `page-${String(page).padStart(3, '0')}`;

export const TOTAL_MAGAZINE_PAGES = Math.max(
  1,
  Number(process.env.NEXT_PUBLIC_MAGAZINE_TOTAL_PAGES) || 82
);

export function isCloudinaryConfigured(): boolean {
  return Boolean(CLOUD_NAME && CLOUD_NAME !== 'your_cloud_name');
}

/** URL for a single magazine page (1-based), optimised, at width `w`. */
export function pageUrl(id: string, page: number, w: number): string {
  return `${base}/w_${w},q_auto,f_auto/${id}/${pageName(page)}.webp`;
}

export function pdfDownload(id: string): string {
  return `${base}/fl_attachment/${id}.pdf`;
}

export function getCloudinaryPageUrl(pageNumber: number): string | null {
  if (!isCloudinaryConfigured()) return null;
  const padded = String(pageNumber).padStart(2, '0');
  const publicId = `${MAGAZINE_FOLDER}/${PAGE_PREFIX}${padded}.${PAGE_FORMAT}`;
  return `${base}/f_auto,q_auto,w_1400/${publicId}`;
}

export function getMagazinePdfUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_MAGAZINE_PDF_URL?.trim();
  if (envUrl) return envUrl;
  if (isCloudinaryConfigured()) {
    return `${base}/fl_attachment/${MAGAZINE_FOLDER}/bhor-26-magazine.pdf`;
  }
  return '';
}

export function buildMagazinePages(totalPages = TOTAL_MAGAZINE_PAGES): MagazinePage[] {
  const cloudinaryActive = isCloudinaryConfigured();

  return Array.from({ length: totalPages }, (_, index) => {
    const pageNumber = index + 1;
    const demo =
      pageNumber === 1
        ? DEMO_IMAGES[0]
        : pageNumber === totalPages
          ? DEMO_IMAGES[6]
          : DEMO_IMAGES[(index % (DEMO_IMAGES.length - 1)) + 1];

    const cloudUrl = getCloudinaryPageUrl(pageNumber);

    return {
      pageNumber,
      title:
        pageNumber === 1
          ? 'Bhor ’26'
          : pageNumber === totalPages
            ? 'Colophon & Back Cover'
            : `${demo.title} · ${String(pageNumber).padStart(2, '0')}`,
      section:
        pageNumber === 1
          ? 'Front Cover'
          : pageNumber === totalPages
            ? 'Back Cover'
            : demo.section,
      caption: demo.caption,
      imageUrl: cloudUrl ?? demo.src,
      isCover: pageNumber === 1,
      isBackCover: pageNumber === totalPages,
      isDemo: !cloudinaryActive,
    };
  });
}

/**
 * Normalizes a mixed list of image URL strings (e.g. from content/content.js)
 * or MagazinePage objects into full MagazinePage entries.
 * If a page uses a placeholder/local demo path and Cloudinary env is configured,
 * it leaves explicit URLs intact and only replaces local demo paths when desired.
 */
export function normalizeMagazinePages(
  rawPages: readonly (string | MagazinePage)[]
): MagazinePage[] {
  const totalPages = rawPages.length;
  return rawPages.map((entry, index) => {
    if (typeof entry !== 'string') return entry;

    const pageNumber = index + 1;
    const isDemo = entry.startsWith('/assets/');
    const demo =
      pageNumber === 1
        ? DEMO_IMAGES[0]
        : pageNumber === totalPages
          ? DEMO_IMAGES[6]
          : DEMO_IMAGES[(index % (DEMO_IMAGES.length - 1)) + 1];

    const resolvedUrl =
      isDemo && isCloudinaryConfigured()
        ? getCloudinaryPageUrl(pageNumber) ?? entry
        : entry;

    return {
      pageNumber,
      title:
        pageNumber === 1
          ? 'Bhor ’26'
          : pageNumber === totalPages
            ? 'Colophon & Back Cover'
            : `${demo.title} · ${String(pageNumber).padStart(2, '0')}`,
      section:
        pageNumber === 1
          ? 'Front Cover'
          : pageNumber === totalPages
            ? 'Back Cover'
            : demo.section,
      caption: demo.caption,
      imageUrl: resolvedUrl,
      isCover: pageNumber === 1,
      isBackCover: pageNumber === totalPages,
      isDemo: isDemo && !isCloudinaryConfigured(),
    };
  });
}
