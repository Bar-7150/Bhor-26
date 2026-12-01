'use client';

import { useRouter } from 'next/navigation';
import { GlassButton } from '@/components/ui/glass-button';

export default function IssueArchiveButton() {
  const router = useRouter();

  return (
    <GlassButton
      size="lg"
      tone="light"
      onClick={() => router.push('/archive')}
      contentClassName="gap-2.5 whitespace-nowrap"
      aria-label="Explore earlier editions in archive"
    >
      <span>Earlier editions</span>
      <span aria-hidden="true" className="text-[#243973]">↗</span>
    </GlassButton>
  );
}
