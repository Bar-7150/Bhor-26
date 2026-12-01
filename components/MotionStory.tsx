'use client';

import { useEffect } from 'react';
import { initializeMotion } from '@/lib/motion';

export default function MotionStory() {
  useEffect(() => initializeMotion(), []);
  return null;
}
