import type { RatingScaleEntry } from '../types';

// One color per rating option, running green (best, first in the scale)
// through to red (last). Positions rather than names, since the scale's
// labels and length are editable.
export function ratingColor(index: number, total: number): string {
  const t = total <= 1 ? 0 : index / (total - 1);
  return `hsl(${Math.round(135 - t * 130)} 62% 36%)`;
}

export function ratingColors(scale: RatingScaleEntry[]): Record<string, string> {
  return Object.fromEntries(scale.map((r, i) => [r.label, ratingColor(i, scale.length)]));
}
