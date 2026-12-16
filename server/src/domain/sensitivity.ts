import { getGameById } from './games.js';

export type SensitivityProfileTier = 'low' | 'medium' | 'high' | 'ultra-high';

export interface ConvertInput {
  sourceGameId: string;
  targetGameId: string;
  sourceSensitivity: number;
  sourceDpi: number;
  targetDpi: number;
}

export interface ConvertResult {
  sourceGame: string;
  targetGame: string;
  sourceSensitivity: number;
  targetSensitivity: number;
  sourceDpi: number;
  targetDpi: number;
  cmPer360: number;
  inPer360: number;
  sourceEdpi: number;
  targetEdpi: number;
  degreesPerCount: number;
  profileTier: SensitivityProfileTier;
}

const CM_PER_INCH = 2.54;

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function classifySensitivity(cmPer360: number): SensitivityProfileTier {
  if (cmPer360 >= 45) return 'low';
  if (cmPer360 >= 25) return 'medium';
  if (cmPer360 >= 15) return 'high';
  return 'ultra-high';
}

export function convertSensitivity(input: ConvertInput): ConvertResult {
  const sourceGame = getGameById(input.sourceGameId);
  const targetGame = getGameById(input.targetGameId);

  if (!sourceGame) {
    throw new Error(`Unsupported source game: ${input.sourceGameId}`);
  }
  if (!targetGame) {
    throw new Error(`Unsupported target game: ${input.targetGameId}`);
  }
  if (!Number.isFinite(input.sourceSensitivity) || input.sourceSensitivity <= 0) {
    throw new Error('Source sensitivity must be a positive number');
  }
  if (!Number.isFinite(input.sourceDpi) || input.sourceDpi < 100 || input.sourceDpi > 32000) {
    throw new Error('Source DPI must be between 100 and 32000');
  }
  if (!Number.isFinite(input.targetDpi) || input.targetDpi < 100 || input.targetDpi > 32000) {
    throw new Error('Target DPI must be between 100 and 32000');
  }

  // Degrees rotated per single mouse count on source setup
  const sourceDegreesPerCount = input.sourceSensitivity * sourceGame.yaw;
  // Counts required for a full 360° turn on source setup
  const countsPer360 = 360 / sourceDegreesPerCount;
  // Physical distance on mousepad
  const inPer360 = countsPer360 / input.sourceDpi;
  const cmPer360 = inPer360 * CM_PER_INCH;

  // Preserve exact physical cm/360° on the target game & target DPI
  const targetCountsPer360 = inPer360 * input.targetDpi;
  const targetDegreesPerCount = 360 / targetCountsPer360;
  const targetSensitivity = targetDegreesPerCount / targetGame.yaw;

  return {
    sourceGame: sourceGame.id,
    targetGame: targetGame.id,
    sourceSensitivity: roundTo(input.sourceSensitivity, 4),
    targetSensitivity: roundTo(targetSensitivity, 4),
    sourceDpi: Math.round(input.sourceDpi),
    targetDpi: Math.round(input.targetDpi),
    cmPer360: roundTo(cmPer360, 2),
    inPer360: roundTo(inPer360, 2),
    sourceEdpi: roundTo(input.sourceSensitivity * input.sourceDpi, 1),
    targetEdpi: roundTo(targetSensitivity * input.targetDpi, 1),
    degreesPerCount: roundTo(targetDegreesPerCount, 6),
    profileTier: classifySensitivity(cmPer360)
  };
}
