'use client';

import 'lenis/dist/lenis.css';
import { useEffect } from 'react';
import { initializeMotion } from '@/lib/motion';

export default function MotionStory() {
  useEffect(() => initializeMotion(), []);
  return null;
}
