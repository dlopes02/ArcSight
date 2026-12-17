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
import { useLanguage } from '../i18n/LanguageContext';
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

const MODE_IDS: TrainingMode[] = ['gridshot', 'tracking', 'micro', 'reflex'];

const WEAPON_IDS: WeaponProfile[] = ['silenced', 'rifle', 'heavy'];

const THEME_IDS: ArenaTheme[] = ['cyber', 'tactical', 'crimson'];

const TARGET_SIZE_IDS: TargetSizePreset[] = ['small', 'normal', 'large'];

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
  const { language, t } = useLanguage();
  const numberLocale = language === 'en' ? 'en-US' : 'pt-PT';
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
    const text = t.arena.discordText({
      tier: rank.tier,
      title: rank.title,
      mode: mode.toUpperCase(),
      durationSec,
      score: hud.score.toLocaleString(numberLocale),
      accuracy: hud.accuracy.toFixed(1),
      reaction: hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : 'N/A',
      bestStreak: hud.bestStreak,
      kps,
      gameShort: targetGame?.shortName ?? 'FPS',
      targetSens: conversion?.targetSensitivity ?? '—',
      targetDpi: conversion?.targetDpi ?? 800,
      cmPer360: conversion?.cmPer360 ?? '—',
      shareUrl
    });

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
      setSaveError(err instanceof Error ? err.message : t.arena.saveScoreError);
    } finally {
      setSavingScore(false);
    }
  };

  return (
    <section className="arena-layout" aria-label={t.arena.sectionAria}>
      <div className="arena-main">
        {/* Top bar: modes + actions */}
        <div className="arena-toolbar">
          <div className="mode-tabs" role="tablist" aria-label={t.arena.modesAria}>
            {MODE_IDS.map((mId) => (
              <button
                key={mId}
                type="button"
                role="tab"
                aria-selected={mode === mId}
                className={`mode-tab ${mode === mId ? 'mode-tab-active' : ''}`}
                onClick={() => setMode(mId)}
              >
                <strong>{t.arena.modes[mId].label}</strong>
                <span>{t.arena.modes[mId].desc}</span>
              </button>
            ))}
          </div>

          <div className="arena-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? t.arena.exitFullscreen : t.arena.enterFullscreen}
              title={t.arena.fullscreenTitle}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              {t.arena.fullscreenBtn}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={toggleSound}
              aria-label={soundOn ? t.arena.muteSfx : t.arena.unmuteSfx}
              title={t.arena.sfxTitle}
            >
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              SFX
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleReset}
              aria-label={t.arena.resetAria}
            >
              <RotateCcw size={16} />
              {t.arena.resetBtn}
            </button>
          </div>
        </div>

        {/* VIP Sub-bar: Duration, Target Size, and 3D Arena Theme */}
        <div className="arena-vip-bar">
          <div className="vip-control-group">
            <span>{t.arena.timeLabel}</span>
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
            <span>{t.arena.targetsLabel}</span>
            {TARGET_SIZE_IDS.map((szId) => (
              <button
                key={szId}
                type="button"
                className={`chip ${targetSize === szId ? 'chip-active' : ''}`}
                onClick={() => setTargetSize(szId)}
              >
                {t.arena.targetSizes[szId]}
              </button>
            ))}
          </div>

          <div className="vip-control-group">
            <span>{t.arena.mapLabel}</span>
            {THEME_IDS.map((thId) => (
              <button
                key={thId}
                type="button"
                className={`chip ${theme === thId ? 'chip-active' : ''}`}
                onClick={() => setTheme(thId)}
              >
                {t.arena.themes[thId]}
              </button>
            ))}
          </div>
        </div>

        {isTouchDevice && (
          <div className="alert-warn">
            <AlertTriangle size={16} />
            {t.arena.touchWarningBefore} <strong>Pointer Lock API</strong> {t.arena.touchWarningAfter}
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
              title={isFullscreen ? t.arena.exitFsTitle : t.arena.enterFsTitle}
              aria-label={isFullscreen ? t.arena.exitFullscreen : t.arena.enterFullscreen}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}

          {/* Live HUD */}
          <div className="hud-bar">
            <div className="hud-pill">
              <span>{t.arena.hudScore}</span>
              <strong>{hud.score.toLocaleString(numberLocale)}</strong>
            </div>
            <div className="hud-pill hud-timer">
              <span>{t.arena.hudTime}</span>
              <strong>{hud.timeLeft.toFixed(1)}s</strong>
            </div>
            <div className="hud-pill">
              <span>{t.arena.hudAccuracy}</span>
              <strong>{hud.accuracy.toFixed(1)}%</strong>
            </div>
            <div className="hud-pill">
              <span>{t.arena.hudReaction}</span>
              <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : '—'}</strong>
            </div>
            {hud.streak >= 3 && (
              <div className="hud-pill hud-streak">
                <span>{t.arena.hudStreak}</span>
                <strong>
                  <Flame size={13} /> {hud.streak}x
                </strong>
              </div>
            )}
          </div>

          <div className="hud-setup-chip">
            {targetGame?.shortName ?? 'FPS'} · {t.arena.hudSens}{' '}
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
                  {hud.state === 'paused' ? t.arena.pausedEyebrow : t.arena.readyEyebrow}
                </span>
                <h3>
                  {hud.state === 'paused'
                    ? t.arena.pausedTitle
                    : t.arena.readyTitle(t.arena.modes[mode].label)}
                </h3>
                <p>
                  {mode === 'tracking'
                    ? t.arena.trackingDesc
                    : mode === 'reflex'
                      ? t.arena.reflexDesc
                      : t.arena.defaultDesc}
                </p>
                <div className="overlay-btn-group">
                  <button type="button" className="btn-primary btn-lg" onClick={handleStart}>
                    <Play size={18} />
                    {hud.state === 'paused' ? t.arena.resumeNow : t.arena.lockAndStart}
                  </button>
                  {!isFullscreen && (
                    <button
                      type="button"
                      className="btn-secondary btn-lg"
                      onClick={() => void handleStartFullscreen()}
                    >
                      <Maximize2 size={17} />
                      {t.arena.fullscreenAndStart}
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
                <h3>
                  {hud.score.toLocaleString(numberLocale)} {t.arena.ptsSuffix}
                </h3>
                <div className="summary-stats summary-stats-4">
                  <div>
                    <span>{t.arena.summaryAccuracy}</span>
                    <strong>{hud.accuracy.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>{t.arena.summaryReaction}</span>
                    <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs}ms` : '—'}</strong>
                  </div>
                  <div>
                    <span>{t.arena.summaryMaxStreak}</span>
                    <strong>{hud.bestStreak}x</strong>
                  </div>
                  <div>
                    <span>{t.arena.summaryPace}</span>
                    <strong>{kps}/s</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-discord"
                  onClick={() => void handleCopyDiscordShare()}
                >
                  {discordCopied ? <Check size={16} /> : <Share2 size={16} />}
                  {discordCopied ? t.arena.discordCopied : t.arena.discordShare}
                </button>

                {!scoreSaved ? (
                  <form className="save-score-form" onSubmit={handleSubmitScore}>
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder={t.arena.nickPlaceholder}
                      maxLength={32}
                      aria-label={t.arena.nickAria}
                    />
                    <button type="submit" className="btn-primary" disabled={savingScore}>
                      <Trophy size={16} />
                      {savingScore ? t.arena.savingScore : t.arena.saveTop10}
                    </button>
                  </form>
                ) : (
                  <p className="save-feedback">{t.arena.scoreSaved}</p>
                )}
                {saveError && <p className="alert-error">{saveError}</p>}

                <div className="overlay-btn-group">
                  <button type="button" className="btn-secondary" onClick={handleStart}>
                    <RotateCcw size={16} />
                    {t.arena.playAgain}
                  </button>
                  {isFullscreen && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => void toggleFullscreen()}
                    >
                      <Minimize2 size={16} />
                      {t.arena.exitFsBtn}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right sidebar: Weapon Audio + VIP Crosshair Studio */}
      <aside className="card crosshair-panel" aria-label={t.arena.sidebarAria}>
        <div className="card-header">
          <div>
            <span className="eyebrow">{t.arena.weaponEyebrow}</span>
            <h3>
              <Crosshair size={16} /> {t.arena.weaponTitle}
            </h3>
          </div>
        </div>

        <div className="weapon-list" role="radiogroup" aria-label={t.arena.weaponGroupAria}>
          {WEAPON_IDS.map((wId) => (
            <button
              key={wId}
              type="button"
              role="radio"
              aria-checked={weapon === wId}
              className={`weapon-btn ${weapon === wId ? 'weapon-btn-active' : ''}`}
              onClick={() => handleSelectWeapon(wId)}
            >
              <strong>{t.arena.weapons[wId].label}</strong>
              <span>{t.arena.weapons[wId].sub}</span>
            </button>
          ))}
        </div>

        <hr className="panel-divider" />

        <div className="card-header">
          <div>
            <span className="eyebrow">{t.arena.crosshairEyebrow}</span>
            <h3>
              <Sliders size={16} /> {t.arena.crosshairTitle}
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
              {t.crosshairPresets[preset.id] ?? preset.name}
            </button>
          ))}
        </div>

        <div className="field">
          <span>{t.arena.crosshairColor}</span>
          <div className="color-swatches">
            {CROSSHAIR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${crosshair.color === hex ? 'swatch-active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => onChangeCrosshair({ ...crosshair, color: hex })}
                aria-label={t.arena.colorAria(hex)}
              />
            ))}
          </div>
        </div>

        <label className="field">
          <span>{t.arena.sizeLabel(crosshair.size)}</span>
          <input
            type="range"
            min={0}
            max={20}
            value={crosshair.size}
            onChange={(e) => onChangeCrosshair({ ...crosshair, size: Number(e.target.value) })}
          />
        </label>

        <label className="field">
          <span>{t.arena.thicknessLabel(crosshair.thickness)}</span>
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
          <span>{t.arena.gapLabel(crosshair.gap)}</span>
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
            <span>{t.arena.dotLabel}</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={crosshair.outline ?? true}
              onChange={(e) => onChangeCrosshair({ ...crosshair, outline: e.target.checked })}
            />
            <span>{t.arena.outlineLabel}</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={crosshair.tStyle ?? false}
              onChange={(e) => onChangeCrosshair({ ...crosshair, tStyle: e.target.checked })}
            />
            <span>{t.arena.tStyleLabel}</span>
          </label>
        </div>
      </aside>
    </section>
  );
}
