import type {
  AimSession,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  SessionTelemetry,
  SetupProfile,
  TrainingMode
} from '../types';
import {
  STANDALONE_GAMES,
  convertSensitivityLocal,
  createLocalProfile,
  deleteLocalProfile,
  getAllLocalSessions,
  getLocalLeaderboard,
  getLocalProfiles,
  saveLocalAimSession
} from '../domain/standalone';

const isGitHubPages =
  typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

let useStandaloneFallback = isGitHubPages;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options
  });

  if (!response.ok) {
    let message = `Erro HTTP ${response.status}`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export async function fetchGames(): Promise<GameDefinition[]> {
  if (useStandaloneFallback) return STANDALONE_GAMES;
  try {
    const data = await request<{ games: GameDefinition[] }>('/api/games');
    return data.games;
  } catch {
    useStandaloneFallback = true;
    return STANDALONE_GAMES;
  }
}

export async function convertSensitivityApi(payload: {
  sourceGameId: string;
  targetGameId: string;
  sourceSensitivity: number;
  sourceDpi: number;
  targetDpi: number;
}): Promise<ConvertResult> {
  if (useStandaloneFallback) return convertSensitivityLocal(payload);
  try {
    return await request<ConvertResult>('/api/convert', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch {
    useStandaloneFallback = true;
    return convertSensitivityLocal(payload);
  }
}

export async function fetchProfiles(): Promise<SetupProfile[]> {
  if (useStandaloneFallback) return getLocalProfiles();
  try {
    const data = await request<{ profiles: SetupProfile[] }>('/api/profiles');
    return data.profiles;
  } catch {
    useStandaloneFallback = true;
    return getLocalProfiles();
  }
}

export async function createProfile(payload: {
  name: string;
  sourceGameId: string;
  targetGameId: string;
  sourceDpi: number;
  targetDpi: number;
  sourceSens: number;
  fov: number;
  crosshair: CrosshairConfig;
}): Promise<SetupProfile> {
  if (useStandaloneFallback) return createLocalProfile(payload);
  try {
    const data = await request<{ profile: SetupProfile }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data.profile;
  } catch {
    useStandaloneFallback = true;
    return createLocalProfile(payload);
  }
}

export async function deleteProfile(id: number): Promise<void> {
  if (useStandaloneFallback) {
    deleteLocalProfile(id);
    return;
  }
  try {
    await request<{ deleted: boolean }>(`/api/profiles/${id}`, { method: 'DELETE' });
  } catch {
    useStandaloneFallback = true;
    deleteLocalProfile(id);
  }
}

export async function fetchLeaderboard(mode: TrainingMode): Promise<AimSession[]> {
  if (useStandaloneFallback) return getLocalLeaderboard(mode);
  try {
    const data = await request<{ entries: AimSession[] }>(
      `/api/leaderboard?mode=${encodeURIComponent(mode)}`
    );
    return data.entries;
  } catch {
    useStandaloneFallback = true;
    return getLocalLeaderboard(mode);
  }
}

export async function fetchAllSessions(): Promise<AimSession[]> {
  if (useStandaloneFallback) return getAllLocalSessions();
  try {
    const data = await request<{ sessions: AimSession[] }>('/api/sessions');
    return data.sessions;
  } catch {
    useStandaloneFallback = true;
    return getAllLocalSessions();
  }
}

export async function saveAimSession(payload: {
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
}): Promise<AimSession> {
  if (useStandaloneFallback) return saveLocalAimSession(payload);
  try {
    const data = await request<{ session: AimSession }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data.session;
  } catch {
    useStandaloneFallback = true;
    return saveLocalAimSession(payload);
  }
}
