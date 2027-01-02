export type AspectRatioMode = '16:9' | '16:10' | '4:3-stretched';
export type MdvMethod = 'mdv0' | 'mdv133';

export interface ScopePreset {
  id: string;
  label: string;
  gameId: string;
  adsFov: number;
  hipFov: number;
  defaultMultiplier: number;
}

export const SCOPE_PRESETS: ScopePreset[] = [
  { id: 'val-ads', label: 'Valorant ADS (1.25x)', gameId: 'valorant', adsFov: 87.7, hipFov: 103, defaultMultiplier: 1.0 },
  { id: 'val-op', label: 'Valorant Operator (2.5x)', gameId: 'valorant', adsFov: 48.5, hipFov: 103, defaultMultiplier: 1.0 },
  { id: 'cs2-awp1', label: 'CS2 AWP Zoom 1 (40°)', gameId: 'cs2', adsFov: 40, hipFov: 90, defaultMultiplier: 1.0 },
  { id: 'cs2-awp2', label: 'CS2 AWP Zoom 2 (10°)', gameId: 'cs2', adsFov: 10, hipFov: 90, defaultMultiplier: 1.0 },
  { id: 'apex-1x', label: 'Apex 1x Holo / Iron', gameId: 'apex', adsFov: 90, hipFov: 110, defaultMultiplier: 1.0 },
  { id: 'apex-2x', label: 'Apex 2x Bruiser', gameId: 'apex', adsFov: 60, hipFov: 110, defaultMultiplier: 1.0 },
  { id: 'r6-acog', label: 'R6 Siege 2.5x ACOG', gameId: 'r6', adsFov: 38, hipFov: 90, defaultMultiplier: 1.0 },
  { id: 'cod-ads', label: 'COD / Warzone ADS', gameId: 'cod', adsFov: 78, hipFov: 120, defaultMultiplier: 1.0 }
];

// MDV 133% matches the edge of a 4:3 screen. Where that edge falls depends on how each game
// measures its FOV: horizontal 16:9 (most), horizontal 4:3 (CS2, Apex) or vertical (R6).
const EDGE_4_3_BY_GAME: Record<string, number> = { cs2: 1, apex: 1, r6: 4 / 3 };
const EDGE_4_3_DEFAULT = 0.75;

/** CS2 zoom_sensitivity_ratio that feels 1:1 on the AWP's first zoom. */
export const CS2_ZOOM_RATIO_1_1 = 0.8189;
/** At ratio 1, CS2 scales the sensitivity by zoomed FOV / normal FOV. */
export const CS2_AWP_FOV_RATIO = 40 / 90;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function computeAdsMultiplier(
  hipFovDeg: number,
  adsFovDeg: number,
  method: MdvMethod,
  gameId: string
): number {
  const safeHip = Math.max(20, Math.min(150, hipFovDeg));
  const safeAds = Math.max(5, Math.min(safeHip, adsFovDeg));

  if (method === 'mdv0') {
    return Math.tan(toRad(safeAds / 2)) / Math.tan(toRad(safeHip / 2));
  }
  const k = EDGE_4_3_BY_GAME[gameId] ?? EDGE_4_3_DEFAULT;
  return Math.atan(k * Math.tan(toRad(safeAds / 2))) / Math.atan(k * Math.tan(toRad(safeHip / 2)));
}

export function getAspectRatioNote(mode: AspectRatioMode): {
  horizontalSpeedFactor: number;
  recommendedMyaw: string;
} {
  if (mode === '4:3-stretched') {
    return { horizontalSpeedFactor: 1.333, recommendedMyaw: '0.0165' };
  }
  if (mode === '16:10') {
    return { horizontalSpeedFactor: 1.111, recommendedMyaw: '0.0198' };
  }
  return { horizontalSpeedFactor: 1.0, recommendedMyaw: '0.022' };
}
