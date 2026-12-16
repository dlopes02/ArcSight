import type { CrosshairConfig, ProPlayerPreset } from '../types';

export const PRO_PLAYER_PRESETS: ProPlayerPreset[] = [
  {
    id: 'tenz',
    player: 'TenZ',
    team: 'Sentinels',
    role: 'Duelist / Flex',
    gameId: 'valorant',
    dpi: 1600,
    sens: 0.16,
    cm360: 51.03,
    crosshair: {
      color: '#00f5d4',
      size: 5,
      thickness: 2,
      gap: 2,
      dot: false,
      outline: true,
      tStyle: false
    }
  },
  {
    id: 'aspas',
    player: 'aspas',
    team: 'MIBR / Leviatán',
    role: 'Entry Duelist',
    gameId: 'valorant',
    dpi: 800,
    sens: 0.4,
    cm360: 40.82,
    crosshair: {
      color: '#ffffff',
      size: 4,
      thickness: 2,
      gap: 1,
      dot: false,
      outline: true,
      tStyle: false
    }
  },
  {
    id: 'donk',
    player: 'donk',
    team: 'Team Spirit',
    role: 'Rifler (#1 HLTV)',
    gameId: 'cs2',
    dpi: 800,
    sens: 1.25,
    cm360: 41.56,
    crosshair: {
      color: '#22c55e',
      size: 4,
      thickness: 2,
      gap: 1,
      dot: false,
      outline: false,
      tStyle: false
    }
  },
  {
    id: 's1mple',
    player: 's1mple',
    team: 'NAVI Legend',
    role: 'AWPer / Hybrid',
    gameId: 'cs2',
    dpi: 400,
    sens: 3.09,
    cm360: 33.63,
    crosshair: {
      color: '#00f5d4',
      size: 3,
      thickness: 2,
      gap: 1,
      dot: true,
      outline: false,
      tStyle: false
    }
  },
  {
    id: 'm0nesy',
    player: 'm0NESY',
    team: 'G2 Esports',
    role: 'Star AWPer',
    gameId: 'cs2',
    dpi: 400,
    sens: 2.3,
    cm360: 45.18,
    crosshair: {
      color: '#facc15',
      size: 5,
      thickness: 2,
      gap: 2,
      dot: false,
      outline: true,
      tStyle: false
    }
  },
  {
    id: 'hal',
    player: 'ImperialHal',
    team: 'Falcons',
    role: 'IGL / Fragger',
    gameId: 'apex',
    dpi: 800,
    sens: 1.1,
    cm360: 47.23,
    crosshair: {
      color: '#ff4655',
      size: 6,
      thickness: 2,
      gap: 3,
      dot: true,
      outline: true,
      tStyle: false
    }
  }
];

export const CROSSHAIR_PRESETS: Array<{ id: string; name: string; config: CrosshairConfig }> = [
  {
    id: 'val-pro',
    name: 'Cyan Pro',
    config: { color: '#00f5d4', size: 5, thickness: 2, gap: 2, dot: false, outline: true, tStyle: false }
  },
  {
    id: 'one-tap-dot',
    name: 'Ponto Headshot',
    config: { color: '#ff4655', size: 0, thickness: 4, gap: 0, dot: true, outline: true, tStyle: false }
  },
  {
    id: 'cs2-green',
    name: 'CS2 Clássica',
    config: { color: '#22c55e', size: 7, thickness: 2, gap: 3, dot: false, outline: false, tStyle: false }
  },
  {
    id: 't-cross',
    name: 'T-Style',
    config: { color: '#facc15', size: 6, thickness: 2, gap: 2, dot: false, outline: true, tStyle: true }
  }
];
