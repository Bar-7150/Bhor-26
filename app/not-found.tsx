import type { Metadata } from 'next';
import NotFoundStage from '@/components/NotFoundStage';

export const metadata: Metadata = {
  title: '404 — Page Not Found',
  description: 'The requested page could not be found in Bhor ’26.',
};

export default function NotFound() {
  return <NotFoundStage />;
}
