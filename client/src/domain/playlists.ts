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
    titlePt: 'Aquecimento Valorant',
    titleEn: 'Valorant Warmup',
    subtitlePt: 'Alvos pequenos, segurar ângulos e flicks',
    subtitleEn: 'Micro precision, angle holds & clean flicks',
    badge: 'VALORANT',
    steps: [
      { mode: 'sixshot', durationSec: 45, labelPt: 'Sixshot', labelEn: 'Sixshot Precision' },
      { mode: 'peekhold', durationSec: 45, labelPt: 'Segurar ângulo', labelEn: 'Angle Hold & Peek' },
      { mode: 'micro', durationSec: 45, labelPt: 'Ajustes finos', labelEn: 'Micro-Adjustment' }
    ]
  },
  {
    id: 'cs2-prematch',
    titlePt: 'Antes do jogo, CS2',
    titleEn: 'CS2 Pre-Match',
    subtitlePt: 'Counter-strafe, reflexo e headshots',
    subtitleEn: 'Counter-strafing, reflexes & headshot micro',
    badge: 'CS2',
    steps: [
      { mode: 'counterstrafe', durationSec: 45, labelPt: 'Counter-Strafe (A/D)', labelEn: 'Counter-Strafe (A/D)' },
      { mode: 'reflex', durationSec: 45, labelPt: 'Reflex Shot', labelEn: 'Reflex Shot' },
      { mode: 'sixshot', durationSec: 45, labelPt: 'Sixshot', labelEn: 'Sixshot Precision' }
    ]
  },
  {
    id: 'apex-tracking',
    titlePt: 'Tracking para Apex e OW2',
    titleEn: 'Apex and OW2 Tracking',
    subtitlePt: 'Seguir alvos e trocar entre eles',
    subtitleEn: 'Reactive strafe, target switching & smooth tracking',
    badge: 'APEX / OW2',
    steps: [
      { mode: 'strafetrack', durationSec: 45, labelPt: 'Alvo que muda de direção', labelEn: 'Reactive Strafe' },
      { mode: 'switching', durationSec: 45, labelPt: 'Troca de alvos', labelEn: 'Target Switching' },
      { mode: 'tracking', durationSec: 45, labelPt: 'Tracking contínuo', labelEn: 'Smooth Tracking' }
    ]
  },
  {
    id: 'auto-sens',
    titlePt: 'Calibrar sensibilidade (60 s)',
    titleEn: 'Sensitivity Calibration (60 s)',
    subtitlePt: 'Mede os teus erros e sugere um cm/360',
    subtitleEn: 'Measures your misses and suggests a cm/360',
    badge: 'CM/360',
    steps: [
      { mode: 'micro', durationSec: 30, labelPt: 'Flicks curtos', labelEn: 'Micro Flick Test' },
      { mode: 'strafetrack', durationSec: 30, labelPt: 'Alvo em movimento', labelEn: 'Strafe Control Test' }
    ]
  }
];
