import type { CrosshairConfig } from '../types';

const VAL_COLORS: Record<string, string> = {
  '0': '#ffffff',
  '1': '#00ff00',
  '2': '#dfff00',
  '3': '#adff2f',
  '4': '#00ffff',
  '5': '#ff00ff',
  '6': '#ff0000',
  '7': '#00f5d4'
};

export function parseValorantCrosshairCode(raw: string): Partial<CrosshairConfig> | null {
  const trimmed = raw.trim();
  if (!trimmed || !trimmed.includes(';')) return null;

  const tokens = trimmed.split(';');
  const map = new Map<string, string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const key = tokens[i];
    const val = tokens[i + 1];
    if (key && val !== undefined && /^[0-9a-zA-Z]+$/.test(key)) {
      if (['c', 'u', 'o', 'd', '0l', '0t', '0o', 't'].includes(key)) {
        map.set(key, val);
        i++;
      }
    }
  }

  const out: Partial<CrosshairConfig> = {};
  const hex = map.get('u');
  const cIdx = map.get('c');
  if (hex && /^[0-9a-fA-F]{6,8}$/.test(hex)) {
    out.color = `#${hex.slice(0, 6)}`;
  } else if (cIdx && VAL_COLORS[cIdx]) {
    out.color = VAL_COLORS[cIdx];
  }
  if (map.has('o')) out.outline = Number(map.get('o')) > 0;
  if (map.has('d')) out.dot = Number(map.get('d')) > 0;
  if (map.has('t')) out.tStyle = Number(map.get('t')) > 0;
  if (map.has('0l')) {
    const len = Number(map.get('0l'));
    if (Number.isFinite(len)) out.size = Math.max(1, Math.min(20, Math.round(len)));
  }
  if (map.has('0t')) {
    const thick = Number(map.get('0t'));
    if (Number.isFinite(thick)) out.thickness = Math.max(1, Math.min(6, Math.round(thick)));
  }
  if (map.has('0o')) {
    const gap = Number(map.get('0o'));
    if (Number.isFinite(gap)) out.gap = Math.max(0, Math.min(16, Math.round(gap)));
  }

  return Object.keys(out).length > 0 ? out : null;
}

export function exportValorantCrosshairCode(cfg: CrosshairConfig): string {
  const hex = cfg.color.replace('#', '').toUpperCase().padEnd(6, 'F').slice(0, 6);
  const parts = [
    '0',
    'P',
    'c', '8',
    'u', `${hex}FF`,
    'o', cfg.outline ? '1' : '0',
    'd', cfg.dot ? '1' : '0',
    't', cfg.tStyle ? '1' : '0',
    '0l', String(Math.round(cfg.size)),
    '0t', String(Math.round(cfg.thickness)),
    '0o', String(Math.round(cfg.gap)),
    '0a', '1',
    '0f', '0'
  ];
  return parts.join(';');
}

export function parseCs2CrosshairCommand(raw: string): Partial<CrosshairConfig> | null {
  const trimmed = raw.trim();
  if (!trimmed.includes('cl_crosshair')) return null;

  const out: Partial<CrosshairConfig> = {};
  const getNum = (name: string): number | null => {
    const match = trimmed.match(new RegExp(`${name}\\s+(-?\\d+(?:\\.\\d+)?)`));
    return match ? Number(match[1]) : null;
  };

  const size = getNum('cl_crosshairsize');
  if (size !== null) out.size = Math.max(1, Math.min(20, Math.round(size * 2)));

  const thick = getNum('cl_crosshairthickness');
  if (thick !== null) out.thickness = Math.max(1, Math.min(6, Math.round(thick * 2)));

  const gap = getNum('cl_crosshairgap');
  if (gap !== null) out.gap = Math.max(0, Math.min(16, Math.round(gap + 4)));

  const dot = getNum('cl_crosshairdot');
  if (dot !== null) out.dot = dot > 0;

  const outline = getNum('cl_crosshair_drawoutline');
  if (outline !== null) out.outline = outline > 0;

  const tStyle = getNum('cl_crosshair_t');
  if (tStyle !== null) out.tStyle = tStyle > 0;

  const r = getNum('cl_crosshaircolor_r');
  const g = getNum('cl_crosshaircolor_g');
  const b = getNum('cl_crosshaircolor_b');
  if (r !== null && g !== null && b !== null) {
    const hex = [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('');
    out.color = `#${hex}`;
  }

  return Object.keys(out).length > 0 ? out : null;
}

export function exportCs2CrosshairCommand(cfg: CrosshairConfig): string {
  const clean = cfg.color.replace('#', '').padEnd(6, 'f');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 245;
  const b = parseInt(clean.slice(4, 6), 16) || 212;
  return [
    `cl_crosshairsize ${(cfg.size / 2).toFixed(1)}`,
    `cl_crosshairthickness ${(cfg.thickness / 2).toFixed(1)}`,
    `cl_crosshairgap ${Math.round(cfg.gap - 4)}`,
    `cl_crosshairdot ${cfg.dot ? 1 : 0}`,
    `cl_crosshair_drawoutline ${cfg.outline ? 1 : 0}`,
    `cl_crosshair_t ${cfg.tStyle ? 1 : 0}`,
    `cl_crosshaircolor 5`,
    `cl_crosshaircolor_r ${r}`,
    `cl_crosshaircolor_g ${g}`,
    `cl_crosshaircolor_b ${b}`
  ].join('; ');
}
