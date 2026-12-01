import type { WarpCard } from '@/components/ui/warp-carousel';

export interface ArchiveEdition {
  id: string;
  year: string;
  editionLabel: string;
  title: string;
  subtitle: string;
  pagesCount: number;
  coverImage: string;
  href: string;
  warpCard: WarpCard;
}

export const ARCHIVE_EDITIONS: ArchiveEdition[] = [
  {
    id: 'bhor-2025',
    year: '2025',
    editionLabel: 'Edition IV',
    title: 'Nocturnal Orchid',
    subtitle: 'Poems on dusk, memory, and quiet architecture.',
    pagesCount: 76,
    coverImage: '/assets/bhor-orchid.webp',
    href: '/read?page=1',
    warpCard: {
      title: 'Bhor Archive\nEdition IV',
      value: '25',
      unit: 'ed',
      footer: 'Nocturnal Orchid · 76 pages',
      coverImage: '/assets/bhor-orchid.webp',
      detail: 'slider',
      labels: ['2020', '2025'],
      numeral: ['#8cf6ff', '#e4f0ff'],
      accent: '#7fe8ff',
      glow: '#12b0e8',
      mesh: [
        '#022852', '#031e3f', '#031934', '#021831', '#021b36', '#022246',
        '#022345', '#020e1e', '#01040f', '#000416', '#020b31', '#021c57',
        '#01172f', '#01010c', '#03001d', '#0a0f4c', '#112383', '#0b36af',
        '#021142', '#050b47', '#0c2e8f', '#165bd4', '#1675fd', '#167bff',
        '#03288e', '#0438af', '#0d66e7', '#107eec', '#30afff', '#71dcff',
        '#0356e8', '#0259ec', '#0945b0', '#001a49', '#3f7c9d', '#d4ffff',
        '#0365ff', '#0256ea', '#052a87', '#00001f', '#1f4c7b', '#9ee7ff',
      ],
    },
  },
  {
    id: 'bhor-2024',
    year: '2024',
    editionLabel: 'Edition III',
    title: 'Point Cloud',
    subtitle: 'Silver-point gestures and visual essays on distance.',
    pagesCount: 68,
    coverImage: '/assets/bhor-gesture.webp',
    href: '/issue',
    warpCard: {
      title: 'Bhor Archive\nEdition III',
      value: '24',
      unit: 'ed',
      footer: 'Point Cloud · 68 pages',
      coverImage: '/assets/bhor-gesture.webp',
      detail: 'ring',
      numeral: ['#f4eeb6', '#fff8dc'],
      accent: '#f6efc0',
      glow: '#62bce8',
      mesh: [
        '#ff623e', '#f57337', '#e49435', '#fba03f', '#ef6b36', '#f14c36',
        '#f29a3e', '#a0a92e', '#a2ba36', '#fffe65', '#ffd852', '#f2863b',
        '#a5b12e', '#46821d', '#6a6127', '#b88b44', '#b6bd41', '#c4b838',
        '#7e9f27', '#3b5a19', '#412c10', '#0d1700', '#255b0c', '#98ad28',
        '#a5b232', '#3e7c1e', '#002800', '#00300f', '#5b9745', '#c1b833',
        '#f3983b', '#b3b431', '#6fa31f', '#9bc976', '#edd896', '#fd8c3d',
        '#ff5f3b', '#ff7d47', '#ffa880', '#ffc1d8', '#ff8d99', '#ff5438',
      ],
    },
  },
  {
    id: 'bhor-2023',
    year: '2023',
    editionLabel: 'Edition II',
    title: 'Folded Light',
    subtitle: 'Indigo paper studies and nocturnal short fiction.',
    pagesCount: 64,
    coverImage: '/assets/bhor-fold.webp',
    href: '/issue',
    warpCard: {
      title: 'Bhor Archive\nEdition II',
      value: '23',
      unit: 'ed',
      footer: 'Folded Light · 64 pages',
      coverImage: '/assets/bhor-fold.webp',
      detail: 'cross',
      labels: ['Archive', 'II', '64p'],
      numeral: ['#e2a6ff', '#fff6ff'],
      accent: '#d9a8ff',
      glow: '#a5b6e3',
      mesh: [
        '#4c2d5f', '#3b2245', '#3e285b', '#33204f', '#381844', '#572571',
        '#644096', '#4f3688', '#8358f6', '#8d54f3', '#5e20ac', '#6e24b7',
        '#482e6d', '#261b48', '#825bf6', '#d48cff', '#d07bff', '#b359ff',
        '#2d1837', '#140a1b', '#2c1d66', '#3a2383', '#693bca', '#8b42ef',
        '#411c5b', '#300753', '#3b006e', '#500f79', '#7e31c1', '#9541f3',
        '#44245a', '#3f0c69', '#6f15b9', '#d17cff', '#e2a3ff', '#a668ff',
        '#4b2f60', '#4d2172', '#6819aa', '#9b48dc', '#965dc9', '#7745c4',
      ],
    },
  },
];
