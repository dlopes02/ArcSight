import type {
  AimSession,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  SetupProfile,
  TrainingMode
} from '../types';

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
  const data = await request<{ games: GameDefinition[] }>('/api/games');
  return data.games;
}

export async function convertSensitivityApi(payload: {
  sourceGameId: string;
  targetGameId: string;
  sourceSensitivity: number;
  sourceDpi: number;
  targetDpi: number;
}): Promise<ConvertResult> {
  return request<ConvertResult>('/api/convert', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function fetchProfiles(): Promise<SetupProfile[]> {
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
  const data = await request<{ profile: SetupProfile }>('/api/profiles', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data.profile;
}

export async function deleteProfile(id: number): Promise<void> {
  await request<{ deleted: boolean }>(`/api/profiles/${id}`, { method: 'DELETE' });
}

export async function fetchLeaderboard(mode: TrainingMode): Promise<AimSession[]> {
  const data = await request<{ entries: AimSession[] }>(
    `/api/leaderboard?mode=${encodeURIComponent(mode)}`
  );
  return data.entries;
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
}): Promise<AimSession> {
  const data = await request<{ session: AimSession }>('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data.session;
}
