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

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

// Decided once, when the app opens. A request refused later must show its error instead of
// silently moving the user's scores and profiles to the browser storage.
const hasServer: Promise<boolean> = isGitHubPages
  ? Promise.resolve(false)
  : fetch('/api/health')
      .then((res) => res.ok && (res.headers.get('content-type') ?? '').includes('json'))
      .catch(() => false);

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore json parse error
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export async function fetchGames(): Promise<GameDefinition[]> {
  if (!(await hasServer)) return STANDALONE_GAMES;
  try {
    const data = await request<{ games: GameDefinition[] }>('/api/games');
    return data.games;
  } catch {
    // Same list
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
  if (!(await hasServer)) return convertSensitivityLocal(payload);
  try {
    return await request<ConvertResult>('/api/convert', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch {
    // Same formula, and it explains which value is invalid
    return convertSensitivityLocal(payload);
  }
}

export async function fetchProfiles(): Promise<SetupProfile[]> {
  if (!(await hasServer)) return getLocalProfiles();
  const data = await request<{ profiles: SetupProfile[] }>('/api/profiles');
  return data.profiles;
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
  if (!(await hasServer)) return createLocalProfile(payload);
  const data = await request<{ profile: SetupProfile }>('/api/profiles', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data.profile;
}

export async function deleteProfile(id: number): Promise<void> {
  if (!(await hasServer)) {
    deleteLocalProfile(id);
    return;
  }
  try {
    await request<{ deleted: boolean }>(`/api/profiles/${id}`, { method: 'DELETE' });
  } catch (error) {
    // Already deleted, for example in another window
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
}

export async function fetchLeaderboard(mode: TrainingMode): Promise<AimSession[]> {
  if (!(await hasServer)) return getLocalLeaderboard(mode);
  const data = await request<{ entries: AimSession[] }>(
    `/api/leaderboard?mode=${encodeURIComponent(mode)}`
  );
  return data.entries;
}

export async function fetchAllSessions(): Promise<AimSession[]> {
  if (!(await hasServer)) return getAllLocalSessions();
  const data = await request<{ sessions: AimSession[] }>('/api/sessions');
  return data.sessions;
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
  if (!(await hasServer)) return saveLocalAimSession(payload);
  const data = await request<{ session: AimSession }>('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data.session;
}
