import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  Flame,
  Infinity as InfinityIcon
} from 'lucide-react';
import { AimArenaEngine } from '../engine/AimArenaEngine';
import { soundEngine, type HitSoundProfile, type WeaponProfile } from '../engine/sound';
import { CROSSHAIR_PRESETS } from '../domain/proPresets';
import { RANKS, rankAccuracy, rankIndexFor, scorePer30s } from '../domain/rank';
import { getShareUrl } from '../utils/shareUrl';
import type { WarmupPlaylist } from '../domain/playlists';
import {
  exportCs2CrosshairCommand,
  exportValorantCrosshairCode,
  parseCs2CrosshairCommand,
  parseValorantCrosshairCode
} from '../domain/crosshairCodes';
import { useLanguage } from '../i18n/LanguageContext';
import { loadArenaSettings, saveArenaSettings } from '../utils/storage';
import { CrosshairOverlay } from './CrosshairOverlay';
import type {
  ArenaHudStats,
  ArenaTheme,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  SessionTelemetry,
  TargetSizePreset,
  TrainingMode
} from '../types';

interface Arena3DProps {
  targetGame: GameDefinition | undefined;
  conversion: ConvertResult | null;
  fov: number;
  onChangeFov: (fov: number) => void;
  crosshair: CrosshairConfig;
  initialMode?: TrainingMode;
  onChangeMode?: (mode: TrainingMode) => void;
  activePlaylist?: WarmupPlaylist | null;
  playlistStepIdx?: number;
  onAdvancePlaylist?: () => void;
  onClearPlaylist?: () => void;
  onApplyAutoSens?: (targetCm360: number) => void;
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
    telemetry?: SessionTelemetry;
  }) => Promise<void>;
}

const MODE_IDS: TrainingMode[] = [
  'gridshot',
  'sixshot',
  'micro',
  'reflex',
  'tracking',
  'strafetrack',
  'switching',
  'peekhold',
  'counterstrafe'
];

const WEAPON_IDS: WeaponProfile[] = ['silenced', 'rifle', 'heavy'];

const THEME_IDS: ArenaTheme[] = ['default', 'cyber', 'tactical', 'crimson'];

const TARGET_SIZE_IDS: TargetSizePreset[] = ['small', 'normal', 'large'];

const DURATIONS = [15, 30, 60, 0];

/** The summary ignores clicks for this long, and until this long without any click. */
const SUMMARY_LOCK_MS = 1200;
const SUMMARY_QUIET_MS = 700;

function formatElapsed(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

const CROSSHAIR_COLORS = ['#00f5d4', '#ff4655', '#facc15', '#ffffff', '#a855f7', '#22c55e'];

export function Arena3D({
  targetGame,
  conversion,
  fov,
  onChangeFov,
  crosshair,
  initialMode,
  onChangeMode,
  activePlaylist,
  playlistStepIdx = 0,
  onAdvancePlaylist,
  onClearPlaylist,
  onApplyAutoSens,
  onChangeCrosshair,
  onSessionSaved,
  onSaveSession
}: Arena3DProps) {
  const { language, t } = useLanguage();
  const pt = language === 'pt';
  const numberLocale = language === 'en' ? 'en-US' : 'pt-PT';
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<string | null>(null);
  const [autoSensApplied, setAutoSensApplied] = useState(false);
  const viewportShellRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AimArenaEngine | null>(null);

  const [initialArena] = useState(() => loadArenaSettings());
  const [mode, setMode] = useState<TrainingMode>(
    activePlaylist?.steps[playlistStepIdx]?.mode ?? initialMode ?? initialArena.mode
  );
  const [soundOn, setSoundOn] = useState(initialArena.sfxOn);
  const [sfxVolume, setSfxVolume] = useState<number>(initialArena.sfxVolume);
  const [weapon, setWeapon] = useState<WeaponProfile>(initialArena.weapon);
  const [hitSound, setHitSound] = useState<HitSoundProfile>(initialArena.hitSound);
  const [durationSec, setDurationSec] = useState<number>(
    activePlaylist?.steps[playlistStepIdx]?.durationSec ?? initialArena.durationSec
  );

  useEffect(() => {
    if (activePlaylist && activePlaylist.steps[playlistStepIdx]) {
      setMode(activePlaylist.steps[playlistStepIdx].mode);
      setDurationSec(activePlaylist.steps[playlistStepIdx].durationSec);
      setScoreSaved(false);
      setAutoSensApplied(false);
    } else {
      // Routines use other lengths (45 s) that are not in the time options
      setDurationSec((d) => (DURATIONS.includes(d) ? d : 30));
      if (initialMode) setMode(initialMode);
    }
  }, [activePlaylist, playlistStepIdx, initialMode]);
  const [targetSize, setTargetSize] = useState<TargetSizePreset>(initialArena.targetSize);
  const [theme, setTheme] = useState<ArenaTheme>(initialArena.theme);
  const [targetScale, setTargetScale] = useState<number>(initialArena.targetScale);
  const [targetDistance, setTargetDistance] = useState<number>(initialArena.targetDistance);
  const [targetColor, setTargetColor] = useState<string | null>(initialArena.targetColor);
  const [mapColor, setMapColor] = useState<string | null>(initialArena.mapColor);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [playerName, setPlayerName] = useState(initialArena.playerName);
  // The untouched default name follows the selected language
  const shownPlayerName = playerName === 'Player' && pt ? 'Jogador' : playerName;
  const [savingScore, setSavingScore] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [discordCopied, setDiscordCopied] = useState(false);

  useEffect(() => {
    soundEngine.setSfxVolume(sfxVolume);
  }, [sfxVolume]);

  useEffect(() => {
    saveArenaSettings({
      mode,
      weapon,
      hitSound,
      sfxOn: soundOn,
      sfxVolume,
      playerName,
      durationSec,
      targetSize,
      theme,
      targetScale,
      targetDistance,
      targetColor,
      mapColor
    });
  }, [
    mode,
    weapon,
    hitSound,
    soundOn,
    sfxVolume,
    playerName,
    durationSec,
    targetSize,
    theme,
    targetScale,
    targetDistance,
    targetColor,
    mapColor
  ]);

  const [hud, setHud] = useState<ArenaHudStats>({
    state: 'idle',
    score: 0,
    timeLeft: initialArena.durationSec,
    elapsedSec: 0,
    hits: 0,
    shots: 0,
    accuracy: 100,
    avgReactionMs: 0,
    streak: 0,
    bestStreak: 0,
    isLocked: false,
    hitFlashId: 0
  });

  // The player is still shooting when the time ends: no click counts until they stop
  const [summaryLocked, setSummaryLocked] = useState(false);
  const roundFinished = hud.state === 'finished';
  useLayoutEffect(() => {
    if (!roundFinished) return;
    const events = ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick'] as const;
    const unlockAt = performance.now() + SUMMARY_LOCK_MS;
    let timer = 0;
    const block = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      waitForQuiet();
    };
    const release = () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, block, true));
      setSummaryLocked(false);
    };
    const waitForQuiet = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        release,
        Math.max(SUMMARY_QUIET_MS, unlockAt - performance.now())
      );
    };
    events.forEach((name) => window.addEventListener(name, block, true));
    setSummaryLocked(true);
    waitForQuiet();
    return release;
  }, [roundFinished]);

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
      targetScale,
      targetDistance,
      targetColor,
      mapColor,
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
      theme,
      targetScale,
      targetDistance,
      targetColor,
      mapColor
    });
  }, [
    mode,
    degreesPerCount,
    fov,
    durationSec,
    targetSize,
    theme,
    targetScale,
    targetDistance,
    targetColor,
    mapColor
  ]);

  // Only these start a new round; changing the FOV or a colour keeps the finished one as it is
  useEffect(() => {
    setScoreSaved(false);
    setSaveError(null);
    setDiscordCopied(false);
  }, [mode, durationSec, targetSize, targetScale, targetDistance]);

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

  const handleSelectHitSound = (profile: HitSoundProfile) => {
    setHitSound(profile);
    if (!soundOn) {
      setSoundOn(true);
      soundEngine.sfxEnabled = true;
    }
    soundEngine.setHitProfile(profile, true);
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

  const handleFinish = () => {
    engineRef.current?.finishSession();
  };

  // Sensitivity used in the round: adjusting it on the summary must not change the saved result
  const [roundConversion, setRoundConversion] = useState(conversion);
  useEffect(() => {
    if (hud.state !== 'playing') return;
    setRoundConversion(conversion);
    setAutoSensApplied(false);
  }, [hud.state, conversion]);

  const isInfinite = durationSec === 0;
  const effectiveDuration = isInfinite ? Math.max(Math.round(hud.elapsedSec ?? 0), 1) : durationSec;
  const rank =
    RANKS[
      rankIndexFor(
        scorePer30s(hud.score, effectiveDuration),
        rankAccuracy([{ mode, accuracy: hud.accuracy }])
      )
    ];
  const kps = (hud.hits / Math.max(effectiveDuration, 1)).toFixed(2);

  // Only these modes show one new target at a time; the others measure the time between hits
  const measuresReaction = mode === 'reflex' || mode === 'peekhold';
  const reactionLabel = measuresReaction ? t.arena.summaryReaction : t.arena.summaryTargetTime;

  const handleCopyDiscordShare = async () => {
    const text = t.arena.discordText({
      tier: rank.tier,
      title: rank.name,
      mode: mode.toUpperCase(),
      durationSec: effectiveDuration,
      score: hud.score.toLocaleString(numberLocale),
      accuracy: hud.accuracy.toFixed(1),
      reaction: hud.avgReactionMs > 0 ? `${hud.avgReactionMs} ms` : 'N/A',
      reactionLabel,
      bestStreak: hud.bestStreak,
      kps,
      gameShort: targetGame?.shortName ?? 'FPS',
      targetSens: roundConversion?.targetSensitivity ?? '—',
      targetDpi: roundConversion?.targetDpi ?? 800,
      cmPer360: roundConversion?.cmPer360 ?? '—',
      shareUrl: getShareUrl()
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
    const used = roundConversion ?? conversion;
    if (!used || !targetGame) return;
    setSavingScore(true);
    setSaveError(null);
    try {
      await onSaveSession({
        playerName: shownPlayerName.trim() || (pt ? 'Convidado' : 'Guest'),
        mode,
        gameId: targetGame.id,
        dpi: used.targetDpi,
        sensitivity: used.targetSensitivity,
        cmPer360: used.cmPer360,
        score: hud.score,
        accuracy: hud.accuracy,
        avgReactionMs: hud.avgReactionMs,
        hits: hud.hits,
        shots: hud.shots,
        durationSec,
        telemetry: hud.telemetry
      });
      setScoreSaved(true);
      onSessionSaved();
    } catch {
      setSaveError(t.arena.saveScoreError);
    } finally {
      setSavingScore(false);
    }
  };

  return (
    <section className="arena-layout" aria-label={t.arena.sectionAria}>
      <div className="arena-main">
        {/* Top bar: playlist banner + modes + actions */}
        {activePlaylist && (
          <div className="playlist-banner">
            <div>
              <span className="playlist-badge">{activePlaylist.badge}</span>
              <strong>{pt ? activePlaylist.titlePt : activePlaylist.titleEn}</strong>
              <span className="muted-inline">
                {pt ? `Fase ${playlistStepIdx + 1} de ${activePlaylist.steps.length}` : `Stage ${playlistStepIdx + 1} of ${activePlaylist.steps.length}`}
              </span>
            </div>
            {onClearPlaylist && (
              <button type="button" className="btn-ghost btn-sm" onClick={onClearPlaylist}>
                {pt ? 'Sair da rotina' : 'Exit Routine'}
              </button>
            )}
          </div>
        )}
        <div className="arena-toolbar">
          <div className="mode-tabs" role="tablist" aria-label={t.arena.modesAria}>
            {MODE_IDS.map((mId) => (
              <button
                key={mId}
                type="button"
                role="tab"
                aria-selected={mode === mId}
                className={`mode-tab ${mode === mId ? 'mode-tab-active' : ''}`}
                onClick={() => {
                  setMode(mId);
                  if (!activePlaylist) onChangeMode?.(mId);
                }}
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
              {pt ? 'Som' : 'Sound'}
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
                className={`chip ${d === 0 ? 'chip-infinity' : ''} ${durationSec === d ? 'chip-active' : ''}`}
                onClick={() => setDurationSec(d)}
                aria-label={d === 0 ? (pt ? 'Tempo infinito' : 'Infinite time') : `${d}s`}
                title={d === 0 ? (pt ? 'Tempo infinito (treino livre)' : 'Infinite time (free practice)') : `${d}s`}
              >
                {d === 0 ? <InfinityIcon size={17} strokeWidth={2.5} aria-hidden="true" /> : `${d}s`}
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
                onClick={() => {
                  setTheme(thId);
                  setTargetColor(null);
                  setMapColor(null);
                }}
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
            {!isInfinite && (
              <div className="hud-pill">
                <span>{t.arena.hudScore}</span>
                <strong>{hud.score.toLocaleString(numberLocale)}</strong>
              </div>
            )}
            <div className="hud-pill hud-timer">
              <span>{t.arena.hudTime}</span>
              <strong className="hud-timer-value">
                {isInfinite ? (
                  (hud.elapsedSec ?? 0) > 0 ? (
                    <>
                      <InfinityIcon size={17} strokeWidth={2.5} aria-hidden="true" />
                      {` · ${formatElapsed(hud.elapsedSec ?? 0)}`}
                    </>
                  ) : (
                    <InfinityIcon size={20} strokeWidth={2.5} aria-hidden="true" />
                  )
                ) : (
                  `${hud.timeLeft.toFixed(1)}s`
                )}
              </strong>
            </div>
            <div className="hud-pill">
              <span>{t.arena.hudAccuracy}</span>
              <strong>{hud.accuracy.toFixed(1)}%</strong>
            </div>
            <div className="hud-pill">
              <span>{measuresReaction ? t.arena.hudReaction : t.arena.hudTargetTime}</span>
              <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs} ms` : '—'}</strong>
            </div>
            {hud.rawInputActive && (
              <div className="hud-pill hud-raw">
                <span>INPUT</span>
                <strong>RAW</strong>
              </div>
            )}
            {mode === 'counterstrafe' && (
              <div className="hud-pill">
                <span>{pt ? 'MOVIMENTO' : 'MOVE'}</span>
                <strong style={{ color: (hud.moveInaccuracy ?? 0) > 0.28 ? '#ff4655' : '#00f5d4' }}>
                  {(hud.moveInaccuracy ?? 0) > 0.28 ? (pt ? 'IMPRECISO' : 'MOVING') : (pt ? 'PARADO' : 'STILL')}
                </strong>
              </div>
            )}
            {hud.streak >= 3 && (
              <div className="hud-pill hud-streak">
                <span>{t.arena.hudStreak}</span>
                <strong>
                  <Flame size={13} /> {hud.streak}x
                </strong>
              </div>
            )}
          </div>

          {hud.isLocked && (
            <div className="hud-setup-chip">
              {targetGame?.shortName ?? 'FPS'} · {t.arena.hudSens}{' '}
              <strong>{conversion?.targetSensitivity ?? '—'}</strong> ·{' '}
              <strong>{conversion?.cmPer360 ?? '—'} cm/360°</strong> · FOV {fov}°
            </div>
          )}

          {hud.state !== 'finished' && (
            <CrosshairOverlay config={crosshair} hitFlashId={hud.hitFlashId} />
          )}

          {/* Non-blocking bottom dock when idle/paused so 3D map & targets are 100% visible */}
          {(hud.state === 'idle' || hud.state === 'paused') && (
            <div className="arena-start-dock">
              <div className="dock-info">
                <span className="eyebrow">
                  {hud.state === 'paused' ? t.arena.pausedEyebrow : t.arena.readyEyebrow}
                </span>
                <strong>
                  {hud.state === 'paused'
                    ? t.arena.pausedTitle
                    : t.arena.readyTitle(t.arena.modes[mode].label)}
                </strong>
                <span>
                  {pt
                    ? 'Clica na arena ou em Iniciar para prender o rato · ESC pausa · F ecrã inteiro'
                    : 'Click the arena or Start to lock the mouse · ESC pauses · F fullscreen'}
                </span>
              </div>
              <div className="dock-actions">
                <button type="button" className="btn-primary" onClick={handleStart}>
                  <Play size={16} />
                  {hud.state === 'paused'
                    ? pt ? 'Retomar' : 'Resume'
                    : pt ? 'Iniciar treino' : 'Start Training'}
                </button>
                {!isFullscreen && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void handleStartFullscreen()}
                  >
                    <Maximize2 size={15} />
                    {pt ? 'Ecrã inteiro' : 'Fullscreen'}
                  </button>
                )}
                {isInfinite && hud.state === 'paused' && (hud.elapsedSec ?? 0) > 0 && (
                  <button type="button" className="btn-ghost" onClick={handleFinish}>
                    <Trophy size={15} />
                    {pt ? 'Terminar' : 'Finish'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Finished Summary Overlay */}
          {hud.state === 'finished' && (
            <div className="arena-overlay">
              <div className={`overlay-card summary-card ${summaryLocked ? 'summary-locked' : ''}`}>
                {isInfinite ? (
                  <h3>
                    {pt ? 'Treino livre' : 'Free practice'} · {formatElapsed(hud.elapsedSec ?? 0)}
                  </h3>
                ) : (
                  <>
                    <div className={`rank-badge ${rank.cls}`}>
                      <strong>{rank.tier}</strong>
                      <span>{rank.name}</span>
                    </div>
                    <h3>
                      {hud.score.toLocaleString(numberLocale)} {t.arena.ptsSuffix}
                    </h3>
                  </>
                )}
                <div className="summary-stats summary-stats-4">
                  <div>
                    <span>{t.arena.summaryAccuracy}</span>
                    <strong>{hud.accuracy.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>{reactionLabel}</span>
                    <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs} ms` : '—'}</strong>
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

                {hud.telemetry && (
                  <div className="summary-telemetry-box">
                    <div className="summary-tel-row">
                      <span>{pt ? 'Passou do alvo' : 'Overshoot'}: <strong>{hud.telemetry.overshoots}</strong></span>
                      <span>{pt ? 'Ficou curto' : 'Undershoot'}: <strong>{hud.telemetry.undershoots}</strong></span>
                      {hud.avgReactionMs > 0 && (
                        <>
                          <span>{pt ? 'Até ao alvo' : 'Time to target'}: <strong>{hud.telemetry.avgTimeToTargetMs} ms</strong></span>
                          <span>{pt ? 'Correção' : 'Correction'}: <strong>{hud.telemetry.avgMicroCorrectionMs} ms</strong></span>
                        </>
                      )}
                      {hud.telemetry.counterStrafeAvgErrorMs !== undefined && (
                        <span>{pt ? 'De parar ao tiro' : 'Stop to shot'}: <strong>{hud.telemetry.counterStrafeAvgErrorMs} ms</strong></span>
                      )}
                    </div>
                    {hud.telemetry.suggestedCmDeltaPct !== 0 && onApplyAutoSens && roundConversion && (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        disabled={autoSensApplied}
                        onClick={() => {
                          onApplyAutoSens(
                            roundConversion.cmPer360 * (1 + hud.telemetry!.suggestedCmDeltaPct / 100)
                          );
                          setAutoSensApplied(true);
                        }}
                      >
                        {autoSensApplied
                          ? pt ? 'Sensibilidade ajustada' : 'Sensitivity adjusted'
                          : pt
                            ? `Ajustar sensibilidade: ${hud.telemetry.suggestedCmDeltaPct > 0 ? '+8% cm/360' : '-8% cm/360'}`
                            : `Adjust sensitivity: ${hud.telemetry.suggestedCmDeltaPct > 0 ? '+8% cm/360' : '-8% cm/360'}`}
                      </button>
                    )}
                  </div>
                )}

                {activePlaylist && playlistStepIdx + 1 < activePlaylist.steps.length && onAdvancePlaylist && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      onAdvancePlaylist();
                    }}
                  >
                    <Play size={16} />
                    {pt
                      ? `Próximo exercício (${playlistStepIdx + 2}/${activePlaylist.steps.length})`
                      : `Next Drill (${playlistStepIdx + 2}/${activePlaylist.steps.length})`}
                  </button>
                )}

                {!isInfinite && (
                  <button
                    type="button"
                    className="btn-discord"
                    onClick={() => void handleCopyDiscordShare()}
                  >
                    {discordCopied ? <Check size={16} /> : <Share2 size={16} />}
                    {discordCopied ? t.arena.discordCopied : t.arena.discordShare}
                  </button>
                )}

                {isInfinite ? (
                  <p className="save-feedback">
                    {pt
                      ? 'Só para treinar: não conta para pontos nem para o ranking.'
                      : 'Practice only: it does not count for points or the ranking.'}
                  </p>
                ) : !scoreSaved ? (
                  <form className="save-score-form" onSubmit={handleSubmitScore}>
                    <input
                      type="text"
                      value={shownPlayerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder={t.arena.nickPlaceholder}
                      maxLength={32}
                      aria-label={t.arena.nickAria}
                    />
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={savingScore || hud.score === 0}
                    >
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

        <label className="arena-fov-bar">
          <span>{pt ? 'Campo de visão (FOV)' : 'Field of view (FOV)'}</span>
          <input
            type="range"
            min={70}
            max={120}
            step={1}
            value={fov}
            onChange={(e) => onChangeFov(Number(e.target.value))}
            // Otherwise the arrow keys used in Counter-Strafe would keep moving it
            onPointerUp={(e) => e.currentTarget.blur()}
          />
          <strong>{fov}°</strong>
        </label>
      </div>

      {/* Right sidebar: Weapon Audio + VIP Crosshair Studio */}
      <aside className="card crosshair-panel" aria-label={t.arena.sidebarAria}>
        <div className="card-header">
          <div>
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

        <div className="field" style={{ marginTop: 12 }}>
          <span>{pt ? 'Som ao acertar' : 'Target Hit Sound'}</span>
          <div className="weapon-list" role="radiogroup" aria-label={pt ? 'Som do alvo' : 'Target hit sound'}>
            {(
              [
                {
                  id: 'light' as HitSoundProfile,
                  label: pt ? 'Leve' : 'Light',
                  sub: pt ? 'Curto e leve' : 'Short and light'
                },
                {
                  id: 'normal' as HitSoundProfile,
                  label: pt ? 'Normal' : 'Normal',
                  sub: pt ? 'Metálico' : 'Metallic'
                },
                {
                  id: 'heavy' as HitSoundProfile,
                  label: pt ? 'Grave' : 'Heavy',
                  sub: pt ? 'Pesado' : 'Heavy'
                }
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={hitSound === opt.id}
                className={`weapon-btn ${hitSound === opt.id ? 'weapon-btn-active' : ''}`}
                onClick={() => handleSelectHitSound(opt.id)}
              >
                <strong>{opt.label}</strong>
                <span>{opt.sub}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="field" style={{ marginTop: 12 }}>
          <span>
            {pt ? 'Volume' : 'Volume'}:{' '}
            <strong>{Math.round(sfxVolume * 100)}%</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sfxVolume}
            onChange={(e) => {
              const val = Number(e.target.value);
              setSfxVolume(val);
              soundEngine.setSfxVolume(val);
              if (val > 0 && !soundOn) {
                setSoundOn(true);
                soundEngine.sfxEnabled = true;
              }
            }}
            onPointerUp={() => {
              if (sfxVolume > 0) soundEngine.playHit();
            }}
            onTouchEnd={() => {
              if (sfxVolume > 0) soundEngine.playHit();
            }}
            aria-label={pt ? 'Volume da arma e acertos' : 'Weapon and hit volume'}
          />
        </label>

        <hr className="panel-divider" />

        <div className="card-header">
          <div>
            <h3>
              <Sliders size={16} /> {pt ? 'Alvos e mapa' : 'Targets & Map'}
            </h3>
          </div>
        </div>

        <label className="field">
          <span>
            {pt ? 'Tamanho dos alvos' : 'Target Scale'}: <strong>{Math.round(targetScale * 100)}%</strong>
          </span>
          <input
            type="range"
            min={0.4}
            max={1.8}
            step={0.05}
            value={targetScale}
            onChange={(e) => setTargetScale(Number(e.target.value))}
          />
        </label>

        <label className="field">
          <span>
            {pt ? 'Distância dos alvos' : 'Target Distance'}:{' '}
            <strong>
              {targetDistance.toFixed(2)}x ({targetDistance < 0.9 ? (pt ? 'Perto' : 'Close') : targetDistance > 1.15 ? (pt ? 'Longe' : 'Far') : (pt ? 'Normal' : 'Standard')})
            </strong>
          </span>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={targetDistance}
            onChange={(e) => setTargetDistance(Number(e.target.value))}
          />
        </label>

        <div className="field">
          <span>{pt ? 'Cor dos alvos' : 'Target Color'}</span>
          <div className="color-swatches">
            {['#00f5d4', '#ff4655', '#facc15', '#22c55e', '#a855f7', '#ffffff'].map((hex) => (
              <button
                key={`tgt-${hex}`}
                type="button"
                className={`swatch ${targetColor === hex ? 'swatch-active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => setTargetColor(hex)}
                aria-label={`${pt ? 'Cor dos alvos' : 'Target color'} ${hex}`}
              />
            ))}
            <input
              type="color"
              className="color-picker-inline"
              value={targetColor ?? '#00f5d4'}
              onChange={(e) => setTargetColor(e.target.value)}
              title={pt ? 'Cor personalizada do alvo' : 'Custom target color'}
            />
            {targetColor && (
              <button type="button" className="btn-ghost btn-sm" onClick={() => setTargetColor(null)}>
                {pt ? 'Tema' : 'Theme'}
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <span>{pt ? 'Cor das paredes' : 'Map / Wall Color'}</span>
          <div className="color-swatches">
            {['#0d1424', '#1f2937', '#050505', '#1c1917', '#0f172a'].map((hex) => (
              <button
                key={`map-${hex}`}
                type="button"
                className={`swatch ${mapColor === hex ? 'swatch-active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => setMapColor(hex)}
                aria-label={`${pt ? 'Cor das paredes' : 'Map color'} ${hex}`}
              />
            ))}
            <input
              type="color"
              className="color-picker-inline"
              value={mapColor ?? '#0d1424'}
              onChange={(e) => setMapColor(e.target.value)}
              title={pt ? 'Cor personalizada do mapa' : 'Custom map color'}
            />
            {mapColor && (
              <button type="button" className="btn-ghost btn-sm" onClick={() => setMapColor(null)}>
                {pt ? 'Tema' : 'Theme'}
              </button>
            )}
          </div>
        </div>

        <hr className="panel-divider" />

        <div className="card-header">
          <div>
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
                className={`swatch ${crosshair.color.toLowerCase() === hex.toLowerCase() ? 'swatch-active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => onChangeCrosshair({ ...crosshair, color: hex })}
                aria-label={t.arena.colorAria(hex)}
              />
            ))}
            <input
              type="color"
              className="color-picker-inline"
              value={/^#[0-9a-fA-F]{6}$/.test(crosshair.color) ? crosshair.color : '#00f5d4'}
              onChange={(e) => onChangeCrosshair({ ...crosshair, color: e.target.value })}
              title={pt ? 'Cor personalizada da mira' : 'Custom crosshair color'}
              aria-label={pt ? 'Cor personalizada da mira' : 'Custom crosshair color'}
            />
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

        <hr className="panel-divider" />

        <div className="crosshair-codes-box">
          <span className="eyebrow">{pt ? 'Código de mira (Valorant e CS2)' : 'Crosshair Code (Valorant and CS2)'}</span>
          <div className="code-input-row">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={pt ? 'Cola aqui o código' : 'Paste your code'}
              aria-label={pt ? 'Código de mira' : 'Crosshair code'}
            />
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => {
                const parsed = parseValorantCrosshairCode(codeInput) ?? parseCs2CrosshairCommand(codeInput);
                if (parsed) {
                  onChangeCrosshair({ ...crosshair, ...parsed });
                  setCodeFeedback(pt ? 'Mira importada.' : 'Crosshair imported!');
                } else {
                  setCodeFeedback(pt ? 'Código inválido.' : 'Invalid code.');
                }
                window.setTimeout(() => setCodeFeedback(null), 2200);
              }}
            >
              {pt ? 'Importar' : 'Import'}
            </button>
          </div>
          <div className="code-export-row">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(exportValorantCrosshairCode(crosshair));
                setCodeFeedback(pt ? 'Código VAL copiado.' : 'VAL code copied!');
                window.setTimeout(() => setCodeFeedback(null), 2000);
              }}
            >
              {pt ? 'Copiar VAL' : 'Copy VAL'}
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(exportCs2CrosshairCommand(crosshair));
                setCodeFeedback(pt ? 'Comandos CS2 copiados.' : 'CS2 commands copied.');
                window.setTimeout(() => setCodeFeedback(null), 2000);
              }}
            >
              {pt ? 'Copiar CS2' : 'Copy CS2'}
            </button>
          </div>
          {codeFeedback && <span className="save-feedback">{codeFeedback}</span>}
        </div>
      </aside>
    </section>
  );
}
