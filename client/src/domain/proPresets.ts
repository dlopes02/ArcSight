import type { CrosshairConfig, ProPlayerPreset } from '../types';

export const PRO_GAME_BADGES: Record<string, string> = {
  cs2: 'CS2',
  valorant: 'VALORANT',
  apex: 'APEX',
  r6: 'R6 SIEGE',
  cod: 'COD'
};

export const PRO_PLAYER_PRESETS: ProPlayerPreset[] = [
  // CS2 (Top 2)
  {
    id: 'donk',
    player: 'donk',
    team: 'Team Spirit',
    role: 'Entry Rifler',
    gameId: 'cs2',
    dpi: 800,
    sens: 1.25,
    cm360: 41.56,
    crosshair: { color: '#22c55e', size: 4, thickness: 2, gap: 1, dot: false, outline: false, tStyle: false }
  },
  {
    id: 'zywoo',
    player: 'ZywOo',
    team: 'Team Vitality',
    role: 'AWPer / Hybrid',
    gameId: 'cs2',
    dpi: 400,
    sens: 2.0,
    cm360: 51.95,
    crosshair: { color: '#00f5d4', size: 4, thickness: 2, gap: 2, dot: false, outline: true, tStyle: false }
  },
  // Valorant (Top 2)
  {
    id: 'aspas',
    player: 'aspas',
    team: 'MIBR',
    role: 'Entry Duelist',
    gameId: 'valorant',
    dpi: 800,
    sens: 0.4,
    cm360: 40.82,
    crosshair: { color: '#ffffff', size: 4, thickness: 2, gap: 1, dot: false, outline: true, tStyle: false }
  },
  {
    id: 'zmjjkk',
    player: 'ZmjjKK',
    team: 'EDward Gaming',
    role: 'Duelist / OP',
    gameId: 'valorant',
    dpi: 1600,
    sens: 0.2,
    cm360: 40.82,
    crosshair: { color: '#00f5d4', size: 5, thickness: 2, gap: 2, dot: false, outline: true, tStyle: false }
  },
  // Apex Legends (Top 2)
  {
    id: 'zer0',
    player: 'Zer0',
    team: 'Team Falcons',
    role: 'IGL / Fragger',
    gameId: 'apex',
    dpi: 800,
    sens: 1.2,
    cm360: 43.30,
    crosshair: { color: '#ff4655', size: 5, thickness: 2, gap: 2, dot: true, outline: true, tStyle: false }
  },
  {
    id: 'iitztimmy',
    player: 'iiTzTimmy',
    team: '100 Thieves',
    role: 'Fragger / Flex',
    gameId: 'apex',
    dpi: 1800,
    sens: 1.1,
    cm360: 21.00,
    crosshair: { color: '#facc15', size: 5, thickness: 2, gap: 2, dot: false, outline: true, tStyle: false }
  },
  // Rainbow Six Siege (Top 2)
  {
    id: 'shaiiko',
    player: 'Shaiiko',
    team: 'Team BDS',
    role: 'Entry Fragger',
    gameId: 'r6',
    dpi: 400,
    sens: 12,
    cm360: 33.25,
    crosshair: { color: '#00f5d4', size: 4, thickness: 2, gap: 2, dot: true, outline: true, tStyle: false }
  },
  {
    id: 'spoit',
    player: 'Spoit',
    team: 'M80',
    role: 'Flex / Fragger',
    gameId: 'r6',
    dpi: 400,
    sens: 10,
    cm360: 39.90,
    crosshair: { color: '#22c55e', size: 5, thickness: 2, gap: 2, dot: false, outline: true, tStyle: false }
  },
  // Call of Duty / Warzone (Top 2)
  {
    id: 'huskerrs',
    player: 'Huskerrs',
    team: 'Warzone Pro',
    role: 'Slayer',
    gameId: 'cod',
    dpi: 800,
    sens: 6.5,
    cm360: 26.64,
    crosshair: { color: '#ffffff', size: 5, thickness: 2, gap: 2, dot: true, outline: true, tStyle: false }
  },
  {
    id: 'symfuhny',
    player: 'Symfuhny',
    team: 'Warzone Pro',
    role: 'Aggressive Slayer',
    gameId: 'cod',
    dpi: 800,
    sens: 6.0,
    cm360: 28.86,
    crosshair: { color: '#00f5d4', size: 5, thickness: 2, gap: 3, dot: false, outline: true, tStyle: false }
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
