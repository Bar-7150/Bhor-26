import Link from 'next/link';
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

      {/* Overlaid Header & Navigation */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="pointer-events-auto">
          <Link
            className="text-3xl leading-none text-[#090a0e] no-underline sm:text-4xl"
            style={{ fontFamily: 'var(--font-display), Georgia, serif' }}
            href="/"
            aria-label="Bhor, back to home"
          >
            Bhor<span className="text-[#243973]">.</span>
          </Link>
          <p className="mt-1 font-mono text-[10px] tracking-[0.22em] text-[#243973]/80 uppercase sm:text-[11px]">
            Archive · Earlier Editions
          </p>
        </div>

        <nav
          aria-label="Archive navigation"
          className="pointer-events-auto flex items-center gap-4 rounded-full border border-black/[0.06] bg-white/65 px-4 py-2 text-xs font-medium text-[#090a0e] shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-xl sm:gap-6 sm:text-sm"
        >
          <Link href="/" className="text-[#3f4654] no-underline transition hover:text-[#090a0e]">
            Home
          </Link>
          <Link href="/read" className="text-[#3f4654] no-underline transition hover:text-[#090a0e]">
            Current issue
          </Link>
          <Link href="/issue" className="text-[#3f4654] no-underline transition hover:text-[#090a0e]">
            Reading sample
          </Link>
        </nav>
      </header>
    </main>
  );
}
