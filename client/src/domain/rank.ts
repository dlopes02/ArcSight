import type { TrainingMode } from '../types';

export interface Rank {
  tier: string;
  name: string;
  /** Points in a 30 s round */
  minScore: number;
  minAccuracy: number;
  color: string;
  cls: string;
}

// One ladder for the end of the round and for the statistics
export const RANKS: Rank[] = [
  { tier: 'D', name: 'BRONZE', minScore: 0, minAccuracy: 0, color: '#b5764a', cls: 'rank-c' },
  { tier: 'C', name: 'SILVER', minScore: 12000, minAccuracy: 0, color: '#c5c9c7', cls: 'rank-c' },
  { tier: 'B', name: 'GOLD', minScore: 22000, minAccuracy: 0, color: '#e8c46a', cls: 'rank-b' },
  { tier: 'A', name: 'PLATINUM', minScore: 32000, minAccuracy: 0, color: '#9fe3e6', cls: 'rank-a' },
  { tier: 'A+', name: 'EMERALD', minScore: 42000, minAccuracy: 0, color: '#84b082', cls: 'rank-a' },
  { tier: 'S', name: 'DIAMOND', minScore: 52000, minAccuracy: 84, color: '#92bcea', cls: 'rank-s' },
  { tier: 'S+', name: 'CHALLENGER', minScore: 62000, minAccuracy: 88, color: '#ff9a4a', cls: 'rank-splus' }
];

/** Makes rounds of different lengths comparable: points per 30 s. */
export function scorePer30s(score: number, durationSec: number): number {
  return (score / Math.max(durationSec || 30, 15)) * 30;
}

// Here accuracy is the time on target, far lower than the share of shots that hit
const FOLLOW_MODES: TrainingMode[] = ['tracking', 'strafetrack', 'switching'];

/** Average accuracy of the rounds with shots, or null if there are none: then no rank requires it. */
export function rankAccuracy(rounds: { mode: TrainingMode; accuracy: number }[]): number | null {
  const shooting = rounds.filter((r) => !FOLLOW_MODES.includes(r.mode));
  if (shooting.length === 0) return null;
  return shooting.reduce((sum, r) => sum + r.accuracy, 0) / shooting.length;
}

export function rankIndexFor(per30s: number, accuracy: number | null): number {
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (per30s >= r.minScore && (accuracy === null || accuracy >= r.minAccuracy)) idx = i;
  });
  return idx;
}
