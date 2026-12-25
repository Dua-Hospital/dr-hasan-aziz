'use client';

import { useEffect, useState } from 'react';
import { isOnLeave, karachiParts } from '@/lib/clinic-status';
import { LEAVE } from '@/lib/content';

export type KarachiNow = { day: number; minutes: number; onLeave: boolean };

/**
 * Pakistan-time day (0 = Sunday), minutes since midnight and whether the doctor is on leave, refreshed every 60s.
 * `null` during SSR and the first client render, so the static HTML stays neutral
 * and hydration matches.
 */
export function useKarachiNow(): KarachiNow | null {
  const [now, setNow] = useState<KarachiNow | null>(null);
  useEffect(() => {
    const tick = () => {
      const instant = new Date();
      setNow({ ...karachiParts(instant), onLeave: isOnLeave(instant, LEAVE) });
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export type LiveState = 'open' | 'later' | 'off';

/** The dot classes from the mockup: green open, amber later, grey closed. */
export function dotClass(s: LiveState): string {
  return s === 'open' ? 'live' : s === 'later' ? 'live later' : 'live off';
}
