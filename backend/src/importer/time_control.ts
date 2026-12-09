import type { TimeControl } from '../settings/schema.js';

/** Time-control category of a game; only the five playable categories are stored. */
export type TimeControlCategory = TimeControl | 'correspondence' | 'unknown';

/**
 * Category of a manually imported game from its `TimeControl` header, using the Lichess formula:
 * estimated duration = base + 40 x increment; under 30 s ultrabullet, under 180 s bullet, under
 * 480 s blitz, under 1500 s rapid, otherwise classical. `-` and the Chess.com daily form
 * (`1/86400`, moves per period) are correspondence; a missing or unreadable header is unknown.
 */
export function categoriseTimeControl(header: string | undefined): TimeControlCategory {
  const value = header?.trim();
  if (value === undefined || value === '' || value === '?') return 'unknown';
  if (value === '-' || /^\d+\/\d+$/.test(value)) return 'correspondence';
  const match = /^(\d+)(?:\+(\d+))?$/.exec(value);
  if (match === null) return 'unknown';
  const estimated = Number(match[1]) + 40 * Number(match[2] ?? 0);
  if (estimated < 30) return 'ultrabullet';
  if (estimated < 180) return 'bullet';
  if (estimated < 480) return 'blitz';
  if (estimated < 1500) return 'rapid';
  return 'classical';
}
