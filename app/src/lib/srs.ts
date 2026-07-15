import type { SrsCard } from './types';

// SM-2 spaced repetition with quality grades 0..5 (we use 1=Again, 3=Hard, 4=Good, 5=Easy)
export function newCard(id: string): SrsCard {
  return { id, reps: 0, ef: 2.5, intervalDays: 0, due: Date.now(), lapses: 0 };
}

export function review(card: SrsCard, quality: 1 | 3 | 4 | 5): SrsCard {
  const c = { ...card };
  if (quality < 3) {
    c.reps = 0;
    c.intervalDays = 0;
    c.lapses += 1;
    c.due = Date.now() + 10 * 60 * 1000; // again in 10 minutes
  } else {
    c.reps += 1;
    if (c.reps === 1) c.intervalDays = 1;
    else if (c.reps === 2) c.intervalDays = 3;
    else c.intervalDays = Math.round(c.intervalDays * c.ef);
    if (quality === 3) c.intervalDays = Math.max(1, Math.round(c.intervalDays * 0.7));
    if (quality === 5) c.intervalDays = Math.round(c.intervalDays * 1.25);
    c.due = Date.now() + c.intervalDays * 24 * 3600 * 1000;
  }
  c.ef = Math.max(1.3, c.ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  return c;
}

export function isDue(card: SrsCard): boolean {
  return card.due <= Date.now();
}
