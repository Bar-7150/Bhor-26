'use client';

import GlyphSwell from '@/components/ui/glyph-swell';

// Module-level tuple keeps GlyphSwell canvas initialized across renders
const ISSUE_GLYPH_COLORS: [string, string, string] = ['#ffffff', '#b8c4dc', '#243973'];

export default function IssueGlyphBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      <GlyphSwell colors={ISSUE_GLYPH_COLORS} className="h-full w-full" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #ffffff 0%, rgba(255, 255, 255, 0) 16%, rgba(255, 255, 255, 0) 84%, #ffffff 100%), radial-gradient(ellipse at 50% 45%, rgba(255, 255, 255, 0.14) 0%, rgba(246, 248, 253, 0.06) 58%, rgba(228, 235, 248, 0.36) 100%)',
        }}
      />
    </div>
  );
}
