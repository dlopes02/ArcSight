export type TrainingMode =
  | 'gridshot'
  | 'tracking'
  | 'micro'
  | 'reflex'
  | 'sixshot'
  | 'switching'
  | 'strafetrack'
  | 'peekhold'
  | 'counterstrafe';
export type ArenaTheme = 'default' | 'cyber' | 'tactical' | 'crimson';
export type TargetSizePreset = 'small' | 'normal' | 'large';

export interface SessionTelemetry {
  overshoots: number;
  undershoots: number;
  avgTimeToTargetMs: number;
  avgMicroCorrectionMs: number;
  quadrantMisses: { tl: number; tr: number; bl: number; br: number };
  sensAdvice: 'raise' | 'lower' | 'optimal';
  suggestedCmDeltaPct: number;
  counterStrafeAvgErrorMs?: number;
}

export interface GameDefinition {
  id: string;
  name: string;
  shortName: string;
  yaw: number;
  defaultFov: number;
  minSens: number;
  maxSens: number;
  accentColor: string;
  notes: string;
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
  profileTier: 'low' | 'medium' | 'high' | 'ultra-high';
}

export interface CrosshairConfig {
  color: string;
  size: number;
  thickness: number;
  gap: number;
  dot: boolean;
  outline?: boolean;
  tStyle?: boolean;
}

export interface ProPlayerPreset {
  id: string;
  player: string;
  team: string;
  role: string;
  gameId: string;
  dpi: number;
  sens: number;
  cm360: number;
  crosshair: CrosshairConfig;
}

export interface SetupProfile {
  id: number;
  name: string;
  sourceGameId: string;
  targetGameId: string;
  sourceDpi: number;
  targetDpi: number;
  sourceSens: number;
  targetSens: number;
  cmPer360: number;
  fov: number;
  crosshair: CrosshairConfig;
  createdAt: string;
}

export interface AimSession {
  id: number;
  playerName: string;
  mode: TrainingMode;
  gameId: string;
  dpi: number;
  sensitivity: number;
  cmPer360: number;
  score: number;
  accuracy: number;
  avgReactionMs: number;
  hits: number;
  shots: number;
  durationSec: number;
  telemetry?: SessionTelemetry;
  createdAt: string;
}

export interface ArenaHudStats {
  state: 'idle' | 'playing' | 'paused' | 'finished';
  score: number;
  timeLeft: number;
  elapsedSec?: number;
  hits: number;
  shots: number;
  accuracy: number;
  avgReactionMs: number;
  streak: number;
  bestStreak: number;
  isLocked: boolean;
  hitFlashId: number;
  rawInputActive?: boolean;
  moveInaccuracy?: number;
  telemetry?: SessionTelemetry;
}
