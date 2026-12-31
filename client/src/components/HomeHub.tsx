import { ArrowRight, Crosshair, Play, ShieldCheck, SlidersHorizontal, Trophy, Zap } from 'lucide-react';
import { WARMUP_PLAYLISTS, type WarmupPlaylist } from '../domain/playlists';
import { PRO_GAME_BADGES, PRO_PLAYER_PRESETS } from '../domain/proPresets';
import type { AimSession, ConvertResult, GameDefinition, ProPlayerPreset, TrainingMode } from '../types';
import { computeBenchmarkInfo } from './AnalyticsDashboard';
import { useLanguage } from '../i18n/LanguageContext';

interface HomeHubProps {
  targetGame?: GameDefinition;
  conversion: ConvertResult | null;
  sessions: AimSession[];
  lastMode: TrainingMode;
  onStartPlaylist: (playlist: WarmupPlaylist) => void;
  onQuickPlayMode: (mode: TrainingMode) => void;
  onApplyProPreset: (preset: ProPlayerPreset) => void;
  onNavigate: (tab: 'hub' | 'arena' | 'converter' | 'lab' | 'analytics') => void;
}

export function HomeHub({
  targetGame,
  conversion,
  sessions,
  lastMode,
  onStartPlaylist,
  onQuickPlayMode,
  onApplyProPreset,
  onNavigate
}: HomeHubProps) {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const benchmark = computeBenchmarkInfo(sessions, pt);

  return (
    <section className="hub-stack">
      {/* Hero Launchpad */}
      <div className="card hub-hero">
        <div className="hub-hero-main">
          <h2>
            {pt
              ? 'Converte a tua sensibilidade e treina a mira com ela'
              : 'Convert your sensitivity and train your aim with it'}
          </h2>
          <p className="muted-inline">
            {pt
              ? 'A arena 3D usa o teu cm/360° exato e mostra se passas do alvo ou ficas curto. Há rotinas para Valorant, CS2 e Apex.'
              : 'The 3D arena uses your exact cm/360° and shows whether you overshoot or undershoot. Includes routines for Valorant, CS2 and Apex.'}
          </p>
          <div className="hub-hero-actions">
            <button type="button" className="btn-primary" onClick={() => onQuickPlayMode(lastMode)}>
              <Play size={16} /> {pt ? `Treino rápido (${lastMode.toUpperCase()})` : `Quick Play (${lastMode.toUpperCase()})`}
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate('converter')}>
              <SlidersHorizontal size={15} /> {pt ? 'Conversor' : 'Converter'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => onNavigate('lab')}>
              <Zap size={15} /> {'Hardware'}
            </button>
          </div>
        </div>

        <div className="hub-status-card">
          <div className="hub-status-row">
            <span><ShieldCheck size={14} /> {pt ? 'Rank atual' : 'Current Rank'}</span>
            <strong style={{ color: benchmark.rank.color }}>{benchmark.rank.name}</strong>
          </div>
          <div className="hub-status-row">
            <span>{pt ? 'Jogo' : 'Game'}</span>
            <strong>{targetGame?.name ?? 'Valorant'}</strong>
          </div>
          <div className="hub-status-row">
            <span>{pt ? 'Sens / cm360' : 'Sens / cm360'}</span>
            <strong>
              {conversion ? `${conversion.targetSensitivity} · ${conversion.cmPer360} cm` : '—'}
            </strong>
          </div>
          <div className="hub-status-row">
            <span>{pt ? 'Sessões guardadas' : 'Saved Sessions'}</span>
            <strong>{sessions.length}</strong>
          </div>
          <button type="button" className="hub-link-btn" onClick={() => onNavigate('analytics')}>
            <Trophy size={14} /> {pt ? 'Ver estatísticas' : 'View Stats'} <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Warmup Playlists */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <Zap size={18} className="accent-cyan" />
            <h2>{pt ? 'Rotinas de aquecimento' : 'Warmup Routines'}</h2>
          </div>
        </div>
        <div className="playlists-grid">
          {WARMUP_PLAYLISTS.map((pl) => {
            const totalSec = pl.steps.reduce((s, st) => s + st.durationSec, 0);
            return (
              <div key={pl.id} className="playlist-card">
                <div className="playlist-top">
                  <span className="playlist-badge">{pl.badge}</span>
                  <span className="playlist-time">{Math.round(totalSec / 60 * 10) / 10} min · {pl.steps.length} {pt ? 'exercícios' : 'drills'}</span>
                </div>
                <h3>{pt ? pl.titlePt : pl.titleEn}</h3>
                <p>{pt ? pl.subtitlePt : pl.subtitleEn}</p>
                <div className="playlist-steps-mini">
                  {pl.steps.map((st, idx) => (
                    <span key={`${pl.id}-${idx}`} className="step-chip">
                      {pt ? st.labelPt : st.labelEn}
                    </span>
                  ))}
                </div>
                <button type="button" className="btn-primary playlist-start-btn" onClick={() => onStartPlaylist(pl)}>
                  <Play size={14} /> {pt ? 'Começar' : 'Start'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pro Setups Strip */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <Crosshair size={18} className="accent-coral" />
            <h2>{pt ? 'Setups de jogadores profissionais' : 'Pro Player Setups'}</h2>
          </div>
          <button type="button" className="btn-secondary" onClick={() => onNavigate('converter')}>
            {pt ? 'Abrir no conversor' : 'Open in Converter'}
          </button>
        </div>
        <div className="pro-presets-row">
          {PRO_PLAYER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="pro-chip"
              onClick={() => {
                onApplyProPreset(preset);
                onQuickPlayMode(lastMode);
              }}
            >
              <div className="pro-chip-top">
                <strong>{preset.player}</strong>
                <span className="pro-team-game">
                  {preset.team} · <em className="pro-game-pill">{PRO_GAME_BADGES[preset.gameId] ?? preset.gameId.toUpperCase()}</em>
                </span>
              </div>
              <div className="pro-chip-meta">
                <div className="pro-chip-specs">
                  <span>{preset.dpi} DPI</span>
                  <span>Sens {preset.sens}</span>
                </div>
                <strong>{preset.cm360} cm/360°</strong>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
