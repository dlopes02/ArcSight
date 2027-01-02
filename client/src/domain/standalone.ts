import { scorePer30s } from './rank';
import type {
  AimSession,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  SessionTelemetry,
  SetupProfile,
  TrainingMode
} from '../types';

export const STANDALONE_GAMES: GameDefinition[] = [
  {
    id: 'valorant',
    name: 'Valorant',
    shortName: 'VAL',
    yaw: 0.07,
    defaultFov: 103,
    minSens: 0.01,
    maxSens: 10,
    accentColor: '#ff4655',
    notes: 'FOV horizontal fixo em 103° (16:9).'
  },
  {
    id: 'cs2',
    name: 'Counter-Strike 2',
    shortName: 'CS2',
    yaw: 0.022,
    defaultFov: 90,
    minSens: 0.05,
    maxSens: 20,
    accentColor: '#f59e0b',
    notes: 'Usa o m_yaw padrão do Source 2 (0.022).'
  },
  {
    id: 'apex',
    name: 'Apex Legends',
    shortName: 'APEX',
    yaw: 0.022,
    defaultFov: 110,
    minSens: 0.1,
    maxSens: 20,
    accentColor: '#ef4444',
    notes: 'Mesmo fator de yaw (0.022) do CS2, com FOV ajustável até 110°.'
  },
  {
    id: 'overwatch2',
    name: 'Overwatch 2',
    shortName: 'OW2',
    yaw: 0.0066,
    defaultFov: 103,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#f97316',
    notes: 'Escala de sensibilidade mais alta; yaw padrão de 0.0066°.'
  },
  {
    id: 'fortnite',
    name: 'Fortnite',
    shortName: 'FN',
    yaw: 0.005555,
    defaultFov: 80,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#38bdf8',
    notes: 'Valor em percentagem (%) do slider X/Y no menu do jogo.'
  },
  {
    id: 'cod',
    name: 'Call of Duty / Warzone',
    shortName: 'COD',
    yaw: 0.0066,
    defaultFov: 120,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#22c55e',
    notes: 'Escala unificada (MW2/MW3/BO6/Warzone) com yaw de 0.0066°.'
  },
  {
    id: 'r6',
    name: 'Rainbow Six Siege',
    shortName: 'R6',
    yaw: 0.00572957795,
    defaultFov: 90,
    minSens: 1,
    maxSens: 100,
    accentColor: '#a855f7',
    notes: 'Multiplicador padrão 0.02 (equivale a ~0.00573° por unidade).'
  },
  {
    id: 'aimlabs',
    name: 'Aimlabs',
    shortName: 'AIM',
    yaw: 0.05,
    defaultFov: 103,
    minSens: 0.01,
    maxSens: 20,
    accentColor: '#00e5ff',
    notes: 'Escala nativa do Aimlabs (yaw 0.05°, padrão 103° FOV).'
  },
  {
    id: 'kovaaks',
    name: "KovaaK's",
    shortName: 'KVK',
    yaw: 0.022,
    defaultFov: 103,
    minSens: 0.05,
    maxSens: 20,
    accentColor: '#f43f5e',
    notes: 'Escala Quake/Source padrão (m_yaw 0.022).'
  },
  {
    id: 'marvelrivals',
    name: 'Marvel Rivals',
    shortName: 'MR',
    yaw: 0.0066,
    defaultFov: 103,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#eab308',
    notes: 'Escala Unreal/Overwatch (yaw 0.0066°).'
  },
  {
    id: 'thefinals',
    name: 'The Finals',
    shortName: 'FIN',
    yaw: 0.00101,
    defaultFov: 100,
    minSens: 1,
    maxSens: 100,
    accentColor: '#ec4899',
    notes: 'Escala de slider 1-100 do The Finals (~0.00101° por unidade).'
  },
  {
    id: 'pubg',
    name: 'PUBG: Battlegrounds',
    shortName: 'PUBG',
    yaw: 0.002,
    defaultFov: 103,
    minSens: 1,
    maxSens: 100,
    accentColor: '#d97706',
    notes: 'Escala geral do PUBG (yaw aproximado 0.002°).'
  },
  {
    id: 'quake',
    name: 'Quake Champions / Live',
    shortName: 'QC',
    yaw: 0.022,
    defaultFov: 110,
    minSens: 0.05,
    maxSens: 20,
    accentColor: '#f97316',
    notes: 'Engine id Tech / Quake padrão (m_yaw 0.022).'
  }
];

const CM_PER_INCH = 2.54;
const PROFILES_KEY = 'arcsight:standalone:profiles:v1';
const SESSIONS_KEY = 'arcsight:standalone:sessions:v1';

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function classifySensitivity(cmPer360: number): ConvertResult['profileTier'] {
  if (cmPer360 >= 45) return 'low';
  if (cmPer360 >= 25) return 'medium';
  if (cmPer360 >= 15) return 'high';
  return 'ultra-high';
}

export function convertSensitivityLocal(input: {
  sourceGameId: string;
  targetGameId: string;
  sourceSensitivity: number;
  sourceDpi: number;
  targetDpi: number;
}): ConvertResult {
  const sourceGame = STANDALONE_GAMES.find((g) => g.id === input.sourceGameId);
  const targetGame = STANDALONE_GAMES.find((g) => g.id === input.targetGameId);

  if (!sourceGame || !targetGame) {
    throw new Error('Jogo selecionado inválido.');
  }
  if (!Number.isFinite(input.sourceSensitivity) || input.sourceSensitivity <= 0) {
    throw new Error('A sensibilidade deve ser maior que zero.');
  }
  if (
    !Number.isFinite(input.sourceDpi) ||
    input.sourceDpi < 100 ||
    input.sourceDpi > 32000 ||
    !Number.isFinite(input.targetDpi) ||
    input.targetDpi < 100 ||
    input.targetDpi > 32000
  ) {
    throw new Error('O DPI deve estar entre 100 e 32000.');
  }

  const sourceDegreesPerCount = input.sourceSensitivity * sourceGame.yaw;
  const countsPer360 = 360 / sourceDegreesPerCount;
  const inPer360 = countsPer360 / input.sourceDpi;
  const cmPer360 = inPer360 * CM_PER_INCH;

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

const SEED_PROFILES: SetupProfile[] = [
  {
    id: 1,
    name: 'Valorant → CS2',
    sourceGameId: 'valorant',
    targetGameId: 'cs2',
    sourceDpi: 800,
    targetDpi: 800,
    sourceSens: 0.32,
    targetSens: 1.0182,
    cmPer360: 51.03,
    fov: 103,
    crosshair: { color: '#00f5d4', size: 6, thickness: 2, gap: 3, dot: true },
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    name: 'Apex → Valorant',
    sourceGameId: 'apex',
    targetGameId: 'valorant',
    sourceDpi: 1600,
    targetDpi: 800,
    sourceSens: 1.1,
    targetSens: 0.6914,
    cmPer360: 23.62,
    fov: 103,
    crosshair: { color: '#ff4655', size: 5, thickness: 2, gap: 2, dot: false },
    createdAt: new Date().toISOString()
  }
];

function isLegacySeedSession(s: AimSession): boolean {
  return (
    s.id >= 1 &&
    s.id <= 5 &&
    ['Vektor', 'KiraFPS', 'Nyx', 'ZeroLatency', 'OneTapKing'].includes(s.playerName)
  );
}

export function getLocalProfiles(): SetupProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(SEED_PROFILES));
      return SEED_PROFILES;
    }
    return JSON.parse(raw) as SetupProfile[];
  } catch {
    return SEED_PROFILES;
  }
}

export function createLocalProfile(payload: {
  name: string;
  sourceGameId: string;
  targetGameId: string;
  sourceDpi: number;
  targetDpi: number;
  sourceSens: number;
  fov: number;
  crosshair: CrosshairConfig;
}): SetupProfile {
  const converted = convertSensitivityLocal({
    sourceGameId: payload.sourceGameId,
    targetGameId: payload.targetGameId,
    sourceSensitivity: payload.sourceSens,
    sourceDpi: payload.sourceDpi,
    targetDpi: payload.targetDpi
  });

  const list = getLocalProfiles();
  const created: SetupProfile = {
    id: Date.now(),
    name: payload.name,
    sourceGameId: payload.sourceGameId,
    targetGameId: payload.targetGameId,
    sourceDpi: payload.sourceDpi,
    targetDpi: payload.targetDpi,
    sourceSens: converted.sourceSensitivity,
    targetSens: converted.targetSensitivity,
    cmPer360: converted.cmPer360,
    fov: payload.fov,
    crosshair: payload.crosshair,
    createdAt: new Date().toISOString()
  };

  const next = [created, ...list].slice(0, 50);
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return created;
}

export function deleteLocalProfile(id: number): void {
  const next = getLocalProfiles().filter((p) => p.id !== id);
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getAllLocalSessions(): AimSession[] {
  return getAllLocalSessionsRaw();
}

function getAllLocalSessionsRaw(): AimSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AimSession[];
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((s) => !isLegacySeedSession(s));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

function topSessions(sessions: AimSession[], mode: TrainingMode): AimSession[] {
  return sessions
    .filter((s) => s.mode === mode)
    .sort(
      (a, b) =>
        scorePer30s(b.score, b.durationSec) - scorePer30s(a.score, a.durationSec) ||
        b.accuracy - a.accuracy
    )
    .slice(0, 10);
}

export function getLocalLeaderboard(mode: TrainingMode): AimSession[] {
  return topSessions(getAllLocalSessionsRaw(), mode);
}

export function saveLocalAimSession(payload: {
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
}): AimSession {
  const list = getAllLocalSessionsRaw();
  const created: AimSession = {
    id: Date.now(),
    ...payload,
    createdAt: new Date().toISOString()
  };
  // Keep the latest rounds, plus each mode's Top 10 however old it is
  const all = [created, ...list];
  const records = new Set(
    [...new Set(all.map((s) => s.mode))].flatMap((mode) => topSessions(all, mode))
  );
  const next = all.filter((s, idx) => idx < 500 || records.has(s));
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return created;
}
