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
  Crosshair
} from 'lucide-react';
import { AimArenaEngine } from '../engine/AimArenaEngine';
import { soundEngine, type WeaponProfile } from '../engine/sound';
import { loadArenaSettings, saveArenaSettings } from '../utils/storage';
import { CrosshairOverlay } from './CrosshairOverlay';
import type {
  ArenaHudStats,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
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
  { id: 'gridshot', label: 'Gridshot', desc: 'Flicking rápido em 3 alvos' },
  { id: 'tracking', label: 'Tracking', desc: 'Rastreamento contínuo 3D' },
  { id: 'micro', label: 'Micro-Adjust', desc: 'Alvos menores de precisão' }
];

const WEAPON_PROFILES: Array<{ id: WeaponProfile; label: string; sub: string }> = [
  { id: 'silenced', label: 'Phantom / USP-S', sub: 'Silenciada tática' },
  { id: 'rifle', label: 'Vandal / AK-47', sub: 'Rifle de assalto' },
  { id: 'heavy', label: 'Sheriff / AWP', sub: 'Calibre pesado' }
];

const CROSSHAIR_COLORS = ['#00f5d4', '#ff4655', '#facc15', '#ffffff', '#a855f7', '#22c55e'];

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
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [playerName, setPlayerName] = useState(initialArena.playerName);

  useEffect(() => {
    saveArenaSettings({
      mode,
      weapon,
      sfxOn: soundOn,
      playerName
    });
  }, [mode, weapon, soundOn, playerName]);
  const [savingScore, setSavingScore] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [hud, setHud] = useState<ArenaHudStats>({
    state: 'idle',
    score: 0,
    timeLeft: 30,
    hits: 0,
    shots: 0,
    accuracy: 100,
    avgReactionMs: 0,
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
      durationSec: 30,
      onHudUpdate: (stats) => setHud(stats)
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initialize once on mount; live updates flow through updateConfig
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig({ mode, degreesPerCount, fov });
    setScoreSaved(false);
    setSaveError(null);
  }, [mode, degreesPerCount, fov]);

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
    engineRef.current?.startOrResume();
  };

  const handleStartFullscreen = async () => {
    setScoreSaved(false);
    setSaveError(null);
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
    engineRef.current?.resetSession();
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
        durationSec: 30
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
        {/* Top bar */}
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

        {isTouchDevice && (
          <div className="alert-warn">
            <AlertTriangle size={16} />
            A Arena 3D usa <strong>Pointer Lock API</strong> e foi projetada para mouse em desktop.
            No celular, você pode usar o Conversor e conferir o Ranking normalmente!
          </div>
        )}

        {/* 3D Viewport */}
        <div ref={viewportShellRef} className="viewport-shell">
          <div ref={mountRef} className="three-canvas-host" />

          {/* Floating Fullscreen Toggle inside Viewport */}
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
          </div>

          {/* Setup badge */}
          <div className="hud-setup-chip">
            {targetGame?.shortName ?? 'FPS'} · Sens{' '}
            <strong>{conversion?.targetSensitivity ?? '—'}</strong> ·{' '}
            <strong>{conversion?.cmPer360 ?? '—'} cm/360°</strong> · FOV {fov}°
          </div>

          {/* Crosshair */}
          {hud.state !== 'finished' && (
            <CrosshairOverlay config={crosshair} hitFlashId={hud.hitFlashId} />
          )}

          {/* Idle / Paused Overlay */}
          {(hud.state === 'idle' || hud.state === 'paused') && (
            <div className="arena-overlay">
              <div className="overlay-card">
                <span className="eyebrow">
                  {hud.state === 'paused' ? 'SESSÃO PAUSADA (ESC)' : 'ARENA 3D PRONTA'}
                </span>
                <h3>
                  {hud.state === 'paused'
                    ? 'Clique para retomar a mira'
                    : `Treino ${MODES.find((m) => m.id === mode)?.label}`}
                </h3>
                <p>
                  {mode === 'tracking'
                    ? 'Mantenha a mira sobre a esfera em movimento. Pressione F para alternar Tela Cheia.'
                    : 'Atire nos alvos o mais rápido possível. Pressione ESC para pausar ou F para Tela Cheia.'}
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
                <span className="eyebrow">RODADA CONCLUÍDA</span>
                <h3>{hud.score.toLocaleString('pt-BR')} pts</h3>
                <div className="summary-stats">
                  <div>
                    <span>Acertos</span>
                    <strong>
                      {hud.hits}/{hud.shots}
                    </strong>
                  </div>
                  <div>
                    <span>Precisão</span>
                    <strong>{hud.accuracy.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>Reação Média</span>
                    <strong>{hud.avgReactionMs > 0 ? `${hud.avgReactionMs} ms` : '—'}</strong>
                  </div>
                </div>

                {!scoreSaved ? (
                  <form className="save-score-form" onSubmit={handleSubmitScore}>
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Seu nick gamer"
                      maxLength={32}
                      aria-label="Seu nick para o ranking"
                    />
                    <button type="submit" className="btn-primary" disabled={savingScore}>
                      <Trophy size={16} />
                      {savingScore ? 'Enviando...' : 'Salvar no Ranking'}
                    </button>
                  </form>
                ) : (
                  <p className="save-feedback">Pontuação registrada no Ranking!</p>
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

      {/* Right sidebar: Weapon Audio + Crosshair customizer */}
      <aside className="card crosshair-panel" aria-label="Armamento e Customizador de Mira">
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
            <span className="eyebrow">HUD TÁTICO</span>
            <h3>
              <Sliders size={16} /> Mira (Crosshair)
            </h3>
          </div>
        </div>

        <div className="crosshair-preview-box">
          <CrosshairOverlay config={crosshair} hitFlashId={0} />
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
            min={2}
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

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={crosshair.dot}
            onChange={(e) => onChangeCrosshair({ ...crosshair, dot: e.target.checked })}
          />
          <span>Exibir ponto central</span>
        </label>
      </aside>
    </section>
  );
}
