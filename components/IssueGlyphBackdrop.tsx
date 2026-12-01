'use client';

import GlyphSwell from '@/components/ui/glyph-swell';

// Module-level tuple keeps GlyphSwell canvas initialized across renders
const ISSUE_GLYPH_COLORS: [string, string, string] = ['#0b0e18', '#42568c', '#a5b6e3'];

export default function IssueGlyphBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      <GlyphSwell colors={ISSUE_GLYPH_COLORS} className="h-full w-full" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 46%, rgba(41, 60, 112, 0.16) 0%, rgba(11, 14, 24, 0.12) 55%, rgba(9, 10, 14, 0.56) 100%)',
        }}
      />
    </div>
  );
}
