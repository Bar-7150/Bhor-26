import type { WarpCard } from '@/components/ui/warp-carousel';
import { EDITIONS, pageUrl } from '@/lib/cloudinary';

export interface ArchiveEdition {
  id: string;
  year: string;
  editionLabel: string;
  title: string;
  subtitle: string;
  pagesCount: number;
  coverImage: string;
  backCoverImage: string;
  href: string;
  warpCard: WarpCard;
}

const cover25 = pageUrl(EDITIONS['2025'].id, 1, 1200);
const cover24 = pageUrl(EDITIONS['2024'].id, 1, 1200);
const cover23 = pageUrl(EDITIONS['2023'].id, 1, 1200);

export const ARCHIVE_EDITIONS: ArchiveEdition[] = [
  {
    id: 'bhor-2025',
    year: '2025',
    editionLabel: 'Edition IV',
    title: 'Bhor 2025',
    subtitle: 'Annual magazine by KGEC Students’ Union — dawn over lotus waters.',
    pagesCount: EDITIONS['2025'].totalPages,
    coverImage: cover25,
    backCoverImage: pageUrl(EDITIONS['2025'].id, EDITIONS['2025'].totalPages, 1200),
    href: '/read?edition=2025',
    warpCard: {
      title: '',
      value: '',
      coverImage: cover25,
      pureCover: true,
      glow: '#e88d38',
      mesh: [
        '#5c2e14', '#4d230d', '#471e0a', '#4a1f0b', '#562610', '#693218',
        '#733b1e', '#3f1c0b', '#2c1106', '#2a1207', '#4a200d', '#6e3415',
        '#3d1908', '#220b03', '#381307', '#7b3e17', '#b35b20', '#c87228',
        '#5a270d', '#763612', '#a8511b', '#d97a26', '#eba035', '#f2b84a',
        '#723612', '#8f4717', '#c76c23', '#e88d38', '#f5b855', '#ffd782',
        '#6a481e', '#745424', '#866228', '#3c4c26', '#728d5b', '#e5e0c2',
        '#7b5b25', '#765824', '#584821', '#223118', '#4c6844', '#b4c59f',
      ],
    },
  },
  {
    id: 'bhor-2024',
    year: '2024',
    editionLabel: 'Edition III',
    title: 'Bhor 2024',
    subtitle: 'Annual magazine by KGEC Students’ Union — campus chronicle & broadsheet collage.',
    pagesCount: EDITIONS['2024'].totalPages,
    coverImage: cover24,
    backCoverImage: pageUrl(EDITIONS['2024'].id, EDITIONS['2024'].totalPages, 1200),
    href: '/read?edition=2024',
    warpCard: {
      title: '',
      value: '',
      coverImage: cover24,
      pureCover: true,
      glow: '#c2854c',
      mesh: [
        '#2b211a', '#241b15', '#1f1712', '#211913', '#291f18', '#33261d',
        '#392b21', '#241b15', '#19120e', '#1a140f', '#2b2019', '#3d2e23',
        '#2b2019', '#19130f', '#271e18', '#4f3a2a', '#6e523a', '#8c694b',
        '#3d2d22', '#523c2c', '#73553e', '#9c7353', '#b88b64', '#d1a87e',
        '#574030', '#694e3a', '#8d6a4e', '#ab815f', '#c79b74', '#e0bfa0',
        '#47362b', '#523f32', '#664f3f', '#362a22', '#6e5949', '#b8a594',
        '#3d2e24', '#382a21', '#2b2019', '#1c1510', '#45382e', '#917f70',
      ],
    },
  },
  {
    id: 'bhor-2023',
    year: '2023',
    editionLabel: 'Edition II',
    title: 'Bhor 2023',
    subtitle: 'Annual magazine by KGEC Students’ Union — sunrise over violet peaks.',
    pagesCount: EDITIONS['2023'].totalPages,
    coverImage: cover23,
    backCoverImage: pageUrl(EDITIONS['2023'].id, EDITIONS['2023'].totalPages, 1200),
    href: '/read?edition=2023',
    warpCard: {
      title: '',
      value: '',
      coverImage: cover23,
      pureCover: true,
      glow: '#e14d7c',
      mesh: [
        '#4a1275', '#420f6b', '#4d1478', '#561780', '#4f1475', '#5e1a87',
        '#6a1d8f', '#521578', '#752194', '#852491', '#701e8a', '#691b82',
        '#7d228f', '#962787', '#b52f78', '#d43b68', '#c7346c', '#9e287c',
        '#91286f', '#c2365d', '#e84d45', '#f56a38', '#eb5646', '#ba345a',
        '#bf4339', '#e66729', '#fa8e22', '#ffa826', '#f77d2b', '#d94e34',
        '#9a6823', '#bd8126', '#de9c26', '#f5b324', '#c97b28', '#8c6122',
        '#6e571e', '#826922', '#9c7e24', '#b89428', '#877024', '#5e4e1a',
      ],
    },
  },
];
