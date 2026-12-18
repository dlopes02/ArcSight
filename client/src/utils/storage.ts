import type {
  ArenaTheme,
  CrosshairConfig,
  TargetSizePreset,
  TrainingMode
} from '../types';
import type { HitSoundProfile, WeaponProfile } from '../engine/sound';

const APP_SETTINGS_KEY = 'arcsight:settings:v1';
const ARENA_SETTINGS_KEY = 'arcsight:arena:v1';

export interface CachedAppSettings {
  sourceGameId: string;
  targetGameId: string;
  sourceSens: number;
  sourceDpi: number;
  targetDpi: number;
  fov: number;
  crosshair: CrosshairConfig;
  ambientOn: boolean;
  ambientVolume: number;
}

export interface CachedArenaSettings {
  mode: TrainingMode;
  weapon: WeaponProfile;
  hitSound: HitSoundProfile;
  sfxOn: boolean;
  sfxVolume: number;
  playerName: string;
  durationSec: number;
  targetSize: TargetSizePreset;
  theme: ArenaTheme;
  targetScale: number;
  targetDistance: number;
  targetColor: string | null;
  mapColor: string | null;
}

export const DEFAULT_APP_SETTINGS: CachedAppSettings = {
  sourceGameId: 'valorant',
  targetGameId: 'cs2',
  sourceSens: 0.35,
  sourceDpi: 800,
  targetDpi: 800,
  fov: 103,
  crosshair: {
    color: '#ffffff',
    size: 6,
    thickness: 2,
    gap: 3,
    dot: true,
    outline: true,
    tStyle: false
  },
  ambientOn: true,
  ambientVolume: 0.2
};

export const DEFAULT_ARENA_SETTINGS: CachedArenaSettings = {
  mode: 'gridshot',
  weapon: 'silenced',
  hitSound: 'normal',
  sfxOn: true,
  sfxVolume: 0.4,
  playerName: 'Player',
  durationSec: 30,
  targetSize: 'normal',
  theme: 'default',
  targetScale: 1.0,
  targetDistance: 1.0,
  targetColor: null,
  mapColor: null
};

export function loadAppSettings(): CachedAppSettings {
  if (typeof window === 'undefined') return DEFAULT_APP_SETTINGS;
  try {
    const raw = window.localStorage.getItem(APP_SETTINGS_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CachedAppSettings>;

    return {
      sourceGameId:
        typeof parsed.sourceGameId === 'string' && parsed.sourceGameId
          ? parsed.sourceGameId
          : DEFAULT_APP_SETTINGS.sourceGameId,
      targetGameId:
        typeof parsed.targetGameId === 'string' && parsed.targetGameId
          ? parsed.targetGameId
          : DEFAULT_APP_SETTINGS.targetGameId,
      sourceSens:
        typeof parsed.sourceSens === 'number' && Number.isFinite(parsed.sourceSens) && parsed.sourceSens > 0
          ? parsed.sourceSens
          : DEFAULT_APP_SETTINGS.sourceSens,
      sourceDpi:
        typeof parsed.sourceDpi === 'number' && parsed.sourceDpi >= 100 && parsed.sourceDpi <= 32000
          ? parsed.sourceDpi
          : DEFAULT_APP_SETTINGS.sourceDpi,
      targetDpi:
        typeof parsed.targetDpi === 'number' && parsed.targetDpi >= 100 && parsed.targetDpi <= 32000
          ? parsed.targetDpi
          : DEFAULT_APP_SETTINGS.targetDpi,
      fov:
        typeof parsed.fov === 'number' && parsed.fov >= 60 && parsed.fov <= 130
          ? parsed.fov
          : DEFAULT_APP_SETTINGS.fov,
      crosshair: {
        color:
          typeof parsed.crosshair?.color === 'string'
            ? parsed.crosshair.color
            : DEFAULT_APP_SETTINGS.crosshair.color,
        size:
          typeof parsed.crosshair?.size === 'number'
            ? parsed.crosshair.size
            : DEFAULT_APP_SETTINGS.crosshair.size,
        thickness:
          typeof parsed.crosshair?.thickness === 'number'
            ? parsed.crosshair.thickness
            : DEFAULT_APP_SETTINGS.crosshair.thickness,
        gap:
          typeof parsed.crosshair?.gap === 'number'
            ? parsed.crosshair.gap
            : DEFAULT_APP_SETTINGS.crosshair.gap,
        dot:
          typeof parsed.crosshair?.dot === 'boolean'
            ? parsed.crosshair.dot
            : DEFAULT_APP_SETTINGS.crosshair.dot,
        outline:
          typeof parsed.crosshair?.outline === 'boolean'
            ? parsed.crosshair.outline
            : DEFAULT_APP_SETTINGS.crosshair.outline,
        tStyle:
          typeof parsed.crosshair?.tStyle === 'boolean'
            ? parsed.crosshair.tStyle
            : DEFAULT_APP_SETTINGS.crosshair.tStyle
      },
      ambientOn:
        typeof parsed.ambientOn === 'boolean'
          ? parsed.ambientOn
          : DEFAULT_APP_SETTINGS.ambientOn,
      ambientVolume:
        typeof parsed.ambientVolume === 'number' &&
        Number.isFinite(parsed.ambientVolume) &&
        parsed.ambientVolume >= 0 &&
        parsed.ambientVolume <= 1
          ? parsed.ambientVolume
          : DEFAULT_APP_SETTINGS.ambientVolume
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveAppSettings(settings: CachedAppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function loadArenaSettings(): CachedArenaSettings {
  if (typeof window === 'undefined') return DEFAULT_ARENA_SETTINGS;
  try {
    const raw = window.localStorage.getItem(ARENA_SETTINGS_KEY);
    if (!raw) return DEFAULT_ARENA_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CachedArenaSettings>;

    const validModes: TrainingMode[] = [
      'gridshot',
      'tracking',
      'micro',
      'reflex',
      'sixshot',
      'switching',
      'strafetrack',
      'peekhold',
      'counterstrafe'
    ];
    const validWeapons: WeaponProfile[] = ['silenced', 'rifle', 'heavy'];
    const validHitSounds: HitSoundProfile[] = ['light', 'normal', 'heavy'];
    const validDurations = [15, 30, 60, 0];
    const validSizes: TargetSizePreset[] = ['small', 'normal', 'large'];
    const validThemes: ArenaTheme[] = ['default', 'cyber', 'tactical', 'crimson'];

    return {
      mode:
        parsed.mode && validModes.includes(parsed.mode)
          ? parsed.mode
          : DEFAULT_ARENA_SETTINGS.mode,
      weapon:
        parsed.weapon && validWeapons.includes(parsed.weapon)
          ? parsed.weapon
          : DEFAULT_ARENA_SETTINGS.weapon,
      hitSound:
        parsed.hitSound && validHitSounds.includes(parsed.hitSound)
          ? parsed.hitSound
          : DEFAULT_ARENA_SETTINGS.hitSound,
      sfxOn:
        typeof parsed.sfxOn === 'boolean' ? parsed.sfxOn : DEFAULT_ARENA_SETTINGS.sfxOn,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' &&
        Number.isFinite(parsed.sfxVolume) &&
        parsed.sfxVolume >= 0 &&
        parsed.sfxVolume <= 1
          ? parsed.sfxVolume
          : DEFAULT_ARENA_SETTINGS.sfxVolume,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.length <= 32
          ? parsed.playerName
          : DEFAULT_ARENA_SETTINGS.playerName,
      durationSec:
        typeof parsed.durationSec === 'number' && validDurations.includes(parsed.durationSec)
          ? parsed.durationSec
          : DEFAULT_ARENA_SETTINGS.durationSec,
      targetSize:
        parsed.targetSize && validSizes.includes(parsed.targetSize)
          ? parsed.targetSize
          : DEFAULT_ARENA_SETTINGS.targetSize,
      theme:
        parsed.theme && validThemes.includes(parsed.theme)
          ? parsed.theme
          : DEFAULT_ARENA_SETTINGS.theme,
      targetScale:
        typeof parsed.targetScale === 'number' && parsed.targetScale >= 0.4 && parsed.targetScale <= 1.8
          ? parsed.targetScale
          : DEFAULT_ARENA_SETTINGS.targetScale,
      targetDistance:
        typeof parsed.targetDistance === 'number' && parsed.targetDistance >= 0.5 && parsed.targetDistance <= 2.0
          ? parsed.targetDistance
          : DEFAULT_ARENA_SETTINGS.targetDistance,
      targetColor:
        typeof parsed.targetColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.targetColor)
          ? parsed.targetColor
          : null,
      mapColor:
        typeof parsed.mapColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.mapColor)
          ? parsed.mapColor
          : null
    };
  } catch {
    return DEFAULT_ARENA_SETTINGS;
  }
}

export function saveArenaSettings(settings: CachedArenaSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ARENA_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy errors
  }
}
