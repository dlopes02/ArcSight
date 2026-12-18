import type { TrainingMode } from '../types';

export interface PlaylistStep {
  mode: TrainingMode;
  durationSec: number;
  labelPt: string;
  labelEn: string;
}

export interface WarmupPlaylist {
  id: string;
  titlePt: string;
  titleEn: string;
  subtitlePt: string;
  subtitleEn: string;
  badge: string;
  steps: PlaylistStep[];
}

export const WARMUP_PLAYLISTS: WarmupPlaylist[] = [
  {
    id: 'valorant-warmup',
    titlePt: 'Valorant Radiant Warmup',
    titleEn: 'Valorant Radiant Warmup',
    subtitlePt: 'Precisão micro, angle hold e flicks limpos',
    subtitleEn: 'Micro precision, angle holds & clean flicks',
    badge: 'TAC FPS',
    steps: [
      { mode: 'sixshot', durationSec: 45, labelPt: 'Sixshot Precisão', labelEn: 'Sixshot Precision' },
      { mode: 'peekhold', durationSec: 45, labelPt: 'Angle Hold & Peek', labelEn: 'Angle Hold & Peek' },
      { mode: 'micro', durationSec: 45, labelPt: 'Micro-Ajuste', labelEn: 'Micro-Adjustment' }
    ]
  },
  {
    id: 'cs2-prematch',
    titlePt: 'CS2 Faceit Pre-Match',
    titleEn: 'CS2 Faceit Pre-Match',
    subtitlePt: 'Counter-strafe, reflexo e headshot micro',
    subtitleEn: 'Counter-strafing, reflexes & headshot micro',
    badge: 'CS2',
    steps: [
      { mode: 'counterstrafe', durationSec: 45, labelPt: 'Counter-Strafe (A/D)', labelEn: 'Counter-Strafe (A/D)' },
      { mode: 'reflex', durationSec: 45, labelPt: 'Reflex Shot', labelEn: 'Reflex Shot' },
      { mode: 'sixshot', durationSec: 45, labelPt: 'Sixshot Precisão', labelEn: 'Sixshot Precision' }
    ]
  },
  {
    id: 'apex-tracking',
    titlePt: 'Apex / OW2 Tracking Mastery',
    titleEn: 'Apex / OW2 Tracking Mastery',
    subtitlePt: 'Strafe reativo, target switching e tracking fluido',
    subtitleEn: 'Reactive strafe, target switching & smooth tracking',
    badge: 'TRACK',
    steps: [
      { mode: 'strafetrack', durationSec: 45, labelPt: 'Strafe Reativo', labelEn: 'Reactive Strafe' },
      { mode: 'switching', durationSec: 45, labelPt: 'Target Switching', labelEn: 'Target Switching' },
      { mode: 'tracking', durationSec: 45, labelPt: 'Tracking Contínuo', labelEn: 'Smooth Tracking' }
    ]
  },
  {
    id: 'auto-sens',
    titlePt: 'Calibração Auto-Sens (60s)',
    titleEn: 'Auto-Sens Calibration (60s)',
    subtitlePt: 'Mede overshoot/undershoot para encontrar o cm/360 ideal',
    subtitleEn: 'Measures overshoot/undershoot to find your ideal cm/360',
    badge: 'AI CALIB',
    steps: [
      { mode: 'micro', durationSec: 30, labelPt: 'Teste Micro Flick', labelEn: 'Micro Flick Test' },
      { mode: 'strafetrack', durationSec: 30, labelPt: 'Teste Strafe Control', labelEn: 'Strafe Control Test' }
    ]
  }
];
