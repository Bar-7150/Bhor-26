import type { Metadata } from 'next';
import ArchiveCarousel from '@/components/ArchiveCarousel';
import { ARCHIVE_EDITIONS } from '@/content/archive';

export const metadata: Metadata = {
  title: 'Earlier editions',
  description: 'Explore previous-year editions and cover studies of Bhor.',
};

export default function ArchivePage() {
  return (
    <main className="relative h-screen w-full overflow-hidden bg-[#f4f5f8]">
      {/* Full-viewport Warp Carousel */}
      <ArchiveCarousel editions={ARCHIVE_EDITIONS} />
    </main>
  );
}
