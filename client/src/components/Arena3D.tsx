import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Sliders,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Crosshair,
  Share2,
  Check,
  Flame
} from 'lucide-react';
import { AimArenaEngine } from '../engine/AimArenaEngine';
import { soundEngine, type WeaponProfile } from '../engine/sound';
import { CROSSHAIR_PRESETS } from '../domain/proPresets';
import { loadArenaSettings, saveArenaSettings } from '../utils/storage';
import { CrosshairOverlay } from './CrosshairOverlay';
import type {
  ArenaHudStats,
  ArenaTheme,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  TargetSizePreset,
  TrainingMode
} from '../types';

interface Arena3DProps {
  targetGame: GameDefinition | undefined;
  conversion: ConvertResult | null;
  fov: number;
  crosshair: CrosshairConfig;
  onChangeCrosshair: (next: CrosshairConfig) => void;
  onSessionSaved: () => void;
  onSaveSession: (payload: {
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
  }) => Promise<void>;
}

const MODES: Array<{ id: TrainingMode; label: string; desc: string }> = [
  { id: 'gridshot', label: 'Gridshot', desc: 'Flicking rápido 3 alvos' },
  { id: 'tracking', label: 'Tracking', desc: 'Rastreamento contínuo' },
  { id: 'micro', label: 'Micro-Adjust', desc: 'Precisão longa distância' },
  { id: 'reflex', label: 'Reflex VIP', desc: 'One-tap antes de sumir' }
];

const WEAPON_PROFILES: Array<{ id: WeaponProfile; label: string; sub: string }> = [
  { id: 'silenced', label: 'Phantom / USP-S', sub: 'Silenciada tática' },
  { id: 'rifle', label: 'Vandal / AK-47', sub: 'Rifle de assalto' },
  { id: 'heavy', label: 'Sheriff / AWP', sub: 'Calibre pesado' }
];

const THEMES: Array<{ id: ArenaTheme; label: string }> = [
  { id: 'cyber', label: 'Cyber Neon' },
  { id: 'tactical', label: 'Valorant Range' },
  { id: 'crimson', label: 'Crimson Red' }
];

const TARGET_SIZES: Array<{ id: TargetSizePreset; label: string }> = [
  { id: 'small', label: 'Pro (1.2x pts)' },
  { id: 'normal', label: 'Padrão' },
  { id: 'large', label: 'Warmup' }
];

const DURATIONS = [15, 30, 60];

const CROSSHAIR_COLORS = ['#00f5d4', '#ff4655', '#facc15', '#ffffff', '#a855f7', '#22c55e'];

function computeMatchRank(score: number, durationSec: number, accuracy: number) {
  const normalized = (score / Math.max(durationSec, 15)) * 30;
  if (normalized >= 58000 && accuracy >= 88) {
    return { tier: 'S+', title: 'RADIANT / GLOBAL', cls: 'rank-splus' };
  }
  if (normalized >= 44000 && accuracy >= 82) {
    return { tier: 'S', title: 'IMMORTAL', cls: 'rank-s' };
  }
  if (normalized >= 30000) {
    return { tier: 'A', title: 'DIAMOND', cls: 'rank-a' };
  }
  if (normalized >= 18000) {
    return { tier: 'B', title: 'PLATINUM', cls: 'rank-b' };
  }
  return { tier: 'C', title: 'WARMUP', cls: 'rank-c' };
}

export function Arena3D({
  targetGame,
  conversion,
  fov,
  crosshair,
  onChangeCrosshair,
  onSessionSaved,
  onSaveSession
}: Arena3DProps) {
  const viewportShellRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AimArenaEngine | null>(null);

  const [initialArena] = useState(() => loadArenaSettings());
  const [mode, setMode] = useState<TrainingMode>(initialArena.mode);
  const [soundOn, setSoundOn] = useState(initialArena.sfxOn);
  const [weapon, setWeapon] = useState<WeaponProfile>(initialArena.weapon);
  const [durationSec, setDurationSec] = useState<number>(initialArena.durationSec);
  const [targetSize, setTargetSize] = useState<TargetSizePreset>(initialArena.targetSize);
  const [theme, setTheme] = useState<ArenaTheme>(initialArena.theme);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [playerName, setPlayerName] = useState(initialArena.playerName);
  const [savingScore, setSavingScore] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [discordCopied, setDiscordCopied] = useState(false);

  useEffect(() => {
    saveArenaSettings({
      mode,
      weapon,
      sfxOn: soundOn,
      playerName,
      durationSec,
      targetSize,
      theme
    });
  }, [mode, weapon, soundOn, playerName, durationSec, targetSize, theme]);

  const [hud, setHud] = useState<ArenaHudStats>({
    state: 'idle',
    score: 0,
    timeLeft: initialArena.durationSec,
    hits: 0,
    shots: 0,
    accuracy: 100,
    avgReactionMs: 0,
    streak: 0,
    bestStreak: 0,
    isLocked: false,
    hitFlashId: 0
  });

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
    window.innerWidth < 768;

  const degreesPerCount = conversion?.degreesPerCount ?? 0.0245;

  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new AimArenaEngine(mountRef.current, {
      mode,
      degreesPerCount,
      fov,
      durationSec,
      targetSize,
      theme,
      onHudUpdate: (stats) => setHud(stats)
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig({
      mode,
      degreesPerCount,
      fov,
      durationSec,
      targetSize,
      theme
    });
    setScoreSaved(false);
    setSaveError(null);
    setDiscordCopied(false);
  }, [mode, degreesPerCount, fov, durationSec, targetSize, theme]);

  const toggleFullscreen = useCallback(async () => {
    const shell = viewportShellRef.current;
    if (!shell) return;
    try {
      if (!document.fullscreenElement) {
        await shell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === viewportShellRef.current);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        void toggleFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleFullscreen]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.sfxEnabled = next;
  };

  const handleSelectWeapon = (profile: WeaponProfile) => {
    setWeapon(profile);
    if (!soundOn) {
      setSoundOn(true);
      soundEngine.sfxEnabled = true;
    }
    soundEngine.setWeaponProfile(profile, true);
  };

  const handleStart = () => {
    setScoreSaved(false);
    setSaveError(null);
    setDiscordCopied(false);
    engineRef.current?.startOrResume();
  };

  const handleStartFullscreen = async () => {
    setScoreSaved(false);
    setSaveError(null);
    setDiscordCopied(false);
    if (viewportShellRef.current && !document.fullscreenElement) {
      try {
        await viewportShellRef.current.requestFullscreen();
      } catch {
        // fallback to windowed start
      }
    }
    engineRef.current?.startOrResume();
  };

  const handleReset = () => {
    setScoreSaved(false);
    setSaveError(null);
    setDiscordCopied(false);
    engineRef.current?.resetSession();
  };

  const rank = computeMatchRank(hud.score, durationSec, hud.accuracy);
  const kps = (hud.hits / Math.max(durationSec, 1)).toFixed(2);

  const handleCopyDiscordShare = async () => {
    const shareUrl =
      typeof window !== 'undefined' && window.location.href.startsWith('http')
        ? window.location.href
        : 'https://dlopes02.github.io/arcsight/';
    const text = [
      `🎯 **ARCSIGHT VIP — [${rank.tier} ${rank.title}]**`,
      `🕹️ Modo: **${mode.toUpperCase()}** (${durationSec}s) | Score: **${hud.score.toLocaleString('pt-PT')} pts**`,
      `🔥 Precisão: **${hud.accuracy.toFixed(1)}%** | Reação: **${hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : 'N/A'}** | Streak: **${hud.bestStreak}x** (${kps} alvos/s)`,
      `⚙️ Setup: **${targetGame?.shortName ?? 'FPS'}** · Sens **${conversion?.targetSensitivity ?? '—'}** (${conversion?.targetDpi ?? 800} DPI · ${conversion?.cmPer360 ?? '—'} cm/360°)`,
      `🔗 Tenta bater o meu recorde: ${shareUrl}`
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setDiscordCopied(true);
      window.setTimeout(() => setDiscordCopied(false), 2400);
    } catch {
      // ignore
    }
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversion || !targetGame) return;
    setSavingScore(true);
    setSaveError(null);
    try {
      await onSaveSession({
        playerName: playerName.trim() || 'Guest',
        mode,
        gameId: targetGame.id,
        dpi: conversion.targetDpi,
        sensitivity: conversion.targetSensitivity,
        cmPer360: conversion.cmPer360,
        score: hud.score,
        accuracy: hud.accuracy,
        avgReactionMs: hud.avgReactionMs,
        hits: hud.hits,
        shots: hud.shots,
        durationSec
      });
      setScoreSaved(true);
      onSessionSaved();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Falha ao salvar pontuação');
    } finally {
      setSavingScore(false);
    }
  };

  return (
    <section className="arena-layout" aria-label="Simulador 3D FPS ArcSight">
      <div className="arena-main">
        {/* Top bar: modes + actions */}
        <div className="arena-toolbar">
          <div className="mode-tabs" role="tablist" aria-label="Modos de treino 3D">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                className={`mode-tab ${mode === m.id ? 'mode-tab-active' : ''}`}
                onClick={() => setMode(m.id)}
              >
                <strong>{m.label}</strong>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          <div className="arena-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}
              title="Atalho: tecla F"
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              Tela Cheia (F)
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={toggleSound}
              aria-label={soundOn ? 'Desativar sons de arma' : 'Ativar sons de arma'}
              title="Sons de disparo e impacto (SFX)"
            >
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              SFX
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleReset}
              aria-label="Reiniciar rodada"
            >
              <RotateCcw size={16} />
              Reset
            </button>
          </div>
        </div>

        {/* VIP Sub-bar: Duration, Target Size, and 3D Arena Theme */}
        <div className="arena-vip-bar">
          <div className="vip-control-group">
            <span>TEMPO:</span>
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                className={`chip ${durationSec === d ? 'chip-active' : ''}`}
                onClick={() => setDurationSec(d)}
              >
                {d}s
              </button>
            ))}
          </div>

          <div className="vip-control-group">
            <span>ALVOS:</span>
            {TARGET_SIZES.map((sz) => (
              <button
                key={sz.id}
                type="button"
                className={`chip ${targetSize === sz.id ? 'chip-active' : ''}`}
                onClick={() => setTargetSize(sz.id)}
              >
                {sz.label}
              </button>
            ))}
          </div>

          <div className="vip-control-group">
            <span>MAPA 3D:</span>
            {THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                className={`chip ${theme === th.id ? 'chip-active' : ''}`}
                onClick={() => setTheme(th.id)}
              >
                {th.label}
              </button>
            ))}
          </div>
        </div>

        {isTouchDevice && (
          <div className="alert-warn">
            <AlertTriangle size={16} />
            A Arena 3D usa <strong>Pointer Lock API</strong> e foi projetada para rato em desktop.
            No telemóvel, podes usar o Conversor, o Teste de Reflexo e o Ranking!
          </div>
        )}

        {/* 3D Viewport */}
        <div ref={viewportShellRef} className="viewport-shell">
          <div ref={mountRef} className="three-canvas-host" />

          {!hud.isLocked && (
            <button
              type="button"
              className="viewport-fs-btn"
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? 'Sair da Tela Cheia (ESC / F)' : 'Tela Cheia (F)'}
              aria-label={isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}

          {/* Live HUD */}
          <div className="hud-bar">
            <div className="hud-pill">
              <span>SCORE</span>
              <strong>{hud.score.toLocaleString('pt-BR')}</strong>
            </div>
            <div className="hud-pill hud-timer">
              <span>TEMPO</span>
              <strong>{hud.timeLeft.toFixed(1)}s</strong>
            </div>
            <div className="hud-pill">
              <span>PRECISÃO</span>
              <strong>{hud.accuracy.toFixed(1)}%</strong>
            </div>
            <div className="hud-pill">
              <span>REAÇÃO</span>
              <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : '—'}</strong>
            </div>
            {hud.streak >= 3 && (
              <div className="hud-pill hud-streak">
                <span>STREAK</span>
                <strong>
                  <Flame size={13} /> {hud.streak}x
                </strong>
              </div>
            )}
          </div>

          <div className="hud-setup-chip">
            {targetGame?.shortName ?? 'FPS'} · Sens{' '}
            <strong>{conversion?.targetSensitivity ?? '—'}</strong> ·{' '}
            <strong>{conversion?.cmPer360 ?? '—'} cm/360°</strong> · FOV {fov}°
          </div>

          {hud.state !== 'finished' && (
            <CrosshairOverlay config={crosshair} hitFlashId={hud.hitFlashId} />
          )}

          {/* Idle / Paused Overlay */}
          {(hud.state === 'idle' || hud.state === 'paused') && (
            <div className="arena-overlay">
              <div className="overlay-card">
                <span className="eyebrow">
                  {hud.state === 'paused' ? 'SESSÃO PAUSADA (ESC)' : 'ARENA 3D VIP PRONTA'}
                </span>
                <h3>
                  {hud.state === 'paused'
                    ? 'Clique para retomar a mira'
                    : `Treino ${MODES.find((m) => m.id === mode)?.label}`}
                </h3>
                <p>
                  {mode === 'tracking'
                    ? 'Mantém a mira sobre a esfera em movimento. Pressiona F para Tela Cheia.'
                    : mode === 'reflex'
                      ? 'Modo VIP One-Tap: acerta o alvo antes de desaparecer (1.15s) para manter o Combo Streak!'
                      : 'Atira nos alvos o mais rápido possível. Pressiona ESC para pausar ou F para Tela Cheia.'}
                </p>
                <div className="overlay-btn-group">
                  <button type="button" className="btn-primary btn-lg" onClick={handleStart}>
                    <Play size={18} />
                    {hud.state === 'paused' ? 'Retomar Agora' : 'Travar Mouse & Iniciar'}
                  </button>
                  {!isFullscreen && (
                    <button
                      type="button"
                      className="btn-secondary btn-lg"
                      onClick={() => void handleStartFullscreen()}
                    >
                      <Maximize2 size={17} />
                      Tela Cheia &amp; Iniciar
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Finished Summary Overlay */}
          {hud.state === 'finished' && (
            <div className="arena-overlay">
              <div className="overlay-card summary-card">
                <div className={`rank-badge ${rank.cls}`}>
                  <strong>{rank.tier}</strong>
                  <span>{rank.title}</span>
                </div>
                <h3>{hud.score.toLocaleString('pt-BR')} pts</h3>
                <div className="summary-stats summary-stats-4">
                  <div>
                    <span>Precisão</span>
                    <strong>{hud.accuracy.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>Reação</span>
                    <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : '—'}</strong>
                  </div>
                  <div>
                    <span>Max Streak</span>
                    <strong>{hud.bestStreak}x</strong>
                  </div>
                  <div>
                    <span>Ritmo</span>
                    <strong>{kps}/s</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-discord"
                  onClick={() => void handleCopyDiscordShare()}
                >
                  {discordCopied ? <Check size={16} /> : <Share2 size={16} />}
                  {discordCopied
                    ? 'Copiado! Faz Ctrl+V no Discord!'
                    : 'Copiar Cartão de Placar para o Discord'}
                </button>

                {!scoreSaved ? (
                  <form className="save-score-form" onSubmit={handleSubmitScore}>
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Teu nick gamer"
                      maxLength={32}
                      aria-label="Teu nick para o ranking"
                    />
                    <button type="submit" className="btn-primary" disabled={savingScore}>
                      <Trophy size={16} />
                      {savingScore ? 'Salvando...' : 'Salvar Top 10'}
                    </button>
                  </form>
                ) : (
                  <p className="save-feedback">Pontuação gravada no Ranking!</p>
                )}
                {saveError && <p className="alert-error">{saveError}</p>}

                <div className="overlay-btn-group">
                  <button type="button" className="btn-secondary" onClick={handleStart}>
                    <RotateCcw size={16} />
                    Jogar Novamente
                  </button>
                  {isFullscreen && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => void toggleFullscreen()}
                    >
                      <Minimize2 size={16} />
                      Sair da Tela Cheia
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right sidebar: Weapon Audio + VIP Crosshair Studio */}
      <aside className="card crosshair-panel" aria-label="Armamento e Estúdio de Mira VIP">
        <div className="card-header">
          <div>
            <span className="eyebrow">ÁUDIO BALÍSTICO</span>
            <h3>
              <Crosshair size={16} /> Som da Arma
            </h3>
          </div>
        </div>

        <div className="weapon-list" role="radiogroup" aria-label="Escolher som de arma">
          {WEAPON_PROFILES.map((w) => (
            <button
              key={w.id}
              type="button"
              role="radio"
              aria-checked={weapon === w.id}
              className={`weapon-btn ${weapon === w.id ? 'weapon-btn-active' : ''}`}
              onClick={() => handleSelectWeapon(w.id)}
            >
              <strong>{w.label}</strong>
              <span>{w.sub}</span>
            </button>
          ))}
        </div>

        <hr className="panel-divider" />

        <div className="card-header">
          <div>
            <span className="eyebrow">HUD TÁTICO VIP</span>
            <h3>
              <Sliders size={16} /> Estúdio de Mira
            </h3>
          </div>
        </div>

        <div className="crosshair-preview-box">
          <CrosshairOverlay config={crosshair} hitFlashId={0} />
        </div>

        <div className="chip-row">
          {CROSSHAIR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="chip"
              onClick={() => onChangeCrosshair(preset.config)}
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="field">
          <span>Cor da Mira</span>
          <div className="color-swatches">
            {CROSSHAIR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${crosshair.color === hex ? 'swatch-active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => onChangeCrosshair({ ...crosshair, color: hex })}
                aria-label={`Cor ${hex}`}
              />
            ))}
          </div>
        </div>

        <label className="field">
          <span>Tamanho ({crosshair.size}px)</span>
          <input
            type="range"
            min={0}
            max={20}
            value={crosshair.size}
            onChange={(e) => onChangeCrosshair({ ...crosshair, size: Number(e.target.value) })}
          />
        </label>

        <label className="field">
          <span>Espessura ({crosshair.thickness}px)</span>
          <input
            type="range"
            min={1}
            max={5}
            value={crosshair.thickness}
            onChange={(e) =>
              onChangeCrosshair({ ...crosshair, thickness: Number(e.target.value) })
            }
          />
        </label>

        <label className="field">
          <span>Espaçamento / Gap ({crosshair.gap}px)</span>
          <input
            type="range"
            min={0}
            max={14}
            value={crosshair.gap}
            onChange={(e) => onChangeCrosshair({ ...crosshair, gap: Number(e.target.value) })}
          />
        </label>

        <div className="checkbox-stack">
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={crosshair.dot}
              onChange={(e) => onChangeCrosshair({ ...crosshair, dot: e.target.checked })}
            />
            <span>Ponto central</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={crosshair.outline ?? true}
              onChange={(e) => onChangeCrosshair({ ...crosshair, outline: e.target.checked })}
            />
            <span>Contorno preto (Outline)</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={crosshair.tStyle ?? false}
              onChange={(e) => onChangeCrosshair({ ...crosshair, tStyle: e.target.checked })}
            />
            <span>Mira em T (T-Style)</span>
          </label>
        </div>
      </aside>
    </section>
  );
}
