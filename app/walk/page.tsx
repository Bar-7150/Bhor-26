import type { Metadata } from 'next';
import WalkSequence from '@/components/WalkSequence';

export const metadata: Metadata = { title: 'Walk' };

export default function WalkPage() {
  return (
    <main>
      <WalkSequence />
    </main>
  );
}
