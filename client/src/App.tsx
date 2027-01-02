import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Crosshair,
  Globe,
  Home,
  Music,
  SlidersHorizontal,
  VolumeX,
  Zap
} from 'lucide-react';
import { useLanguage } from './i18n/LanguageContext';
import { soundEngine } from './engine/sound';
import { loadAppSettings, loadArenaSettings, saveAppSettings } from './utils/storage';
import { runPageTransition } from './utils/pageTransition';
import { WARMUP_PLAYLISTS, type WarmupPlaylist } from './domain/playlists';
import {
  convertSensitivityApi,
  createProfile,
  deleteProfile,
  fetchAllSessions,
  fetchGames,
  fetchLeaderboard,
  fetchProfiles,
  saveAimSession
} from './api/client';
import { ConverterPanel } from './components/ConverterPanel';
import { ProfilesLeaderboard } from './components/ProfilesLeaderboard';
import { VipLab } from './components/VipLab';
import { HomeHub } from './components/HomeHub';
import { LogoMark } from './components/LogoMark';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';

const Arena3D = lazy(() =>
  import('./components/Arena3D').then((m) => ({ default: m.Arena3D }))
);

import type {
  AimSession,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  ProPlayerPreset,
  SetupProfile,
  TrainingMode
} from './types';

type ActiveTab = 'hub' | 'arena' | 'converter' | 'lab' | 'analytics';

const TAB_ORDER: ActiveTab[] = ['hub', 'converter', 'arena', 'analytics', 'lab'];

export function App() {
  const { language, setLanguage, t } = useLanguage();
  const [initialSettings] = useState(() => loadAppSettings());
  const [activeTab, setActiveTabState] = useState<ActiveTab>('hub');
  const currentTabRef = useRef<ActiveTab>('hub');
  const setActiveTab = useCallback((tab: ActiveTab) => {
    const previous = currentTabRef.current;
    if (previous === tab) return;
    currentTabRef.current = tab;
    runPageTransition(
      TAB_ORDER.indexOf(tab) > TAB_ORDER.indexOf(previous) ? 'forward' : 'back',
      () => setActiveTabState(tab)
    );
  }, []);
  const [lastMode, setLastMode] = useState<TrainingMode>(() => loadArenaSettings().mode);
  const [activePlaylist, setActivePlaylist] = useState<WarmupPlaylist | null>(null);
  const [playlistStepIdx, setPlaylistStepIdx] = useState(0);
  const [analyticsSubTab, setAnalyticsSubTab] = useState<'overview' | 'leaderboard'>('overview');
  const [allSessions, setAllSessions] = useState<AimSession[]>([]);
  const [ambientOn, setAmbientOn] = useState(initialSettings.ambientOn);
  const [ambientVolume, setAmbientVolume] = useState(initialSettings.ambientVolume);
  const [games, setGames] = useState<GameDefinition[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  // Converter state (hydrated from browser cache)
  const [sourceGameId, setSourceGameId] = useState(initialSettings.sourceGameId);
  const [targetGameId, setTargetGameId] = useState(initialSettings.targetGameId);
  const [sourceSens, setSourceSens] = useState(initialSettings.sourceSens);
  const [sourceDpi, setSourceDpi] = useState(initialSettings.sourceDpi);
  const [targetDpi, setTargetDpi] = useState(initialSettings.targetDpi);
  const [fov, setFov] = useState(initialSettings.fov);

  const [conversion, setConversion] = useState<ConvertResult | null>(null);
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  const [crosshair, setCrosshair] = useState<CrosshairConfig>(initialSettings.crosshair);

  // Persist user settings automatically to localStorage
  useEffect(() => {
    saveAppSettings({
      sourceGameId,
      targetGameId,
      sourceSens,
      sourceDpi,
      targetDpi,
      fov,
      crosshair,
      ambientOn,
      ambientVolume
    });
  }, [sourceGameId, targetGameId, sourceSens, sourceDpi, targetDpi, fov, crosshair, ambientOn, ambientVolume]);

  // Profiles & Leaderboard
  const [profiles, setProfiles] = useState<SetupProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [leaderboardMode, setLeaderboardMode] = useState<TrainingMode>('gridshot');
  const [leaderboard, setLeaderboard] = useState<AimSession[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  const loadProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    try {
      const data = await fetchProfiles();
      setProfiles(data);
    } catch {
      // keep existing profiles
    } finally {
      setLoadingProfiles(false);
    }
  }, []);

  const leaderboardRequestRef = useRef(0);
  const loadLeaderboard = useCallback(async (mode: TrainingMode) => {
    // A slow reply for the previous mode must not replace the current one
    const requestId = ++leaderboardRequestRef.current;
    setLoadingLeaderboard(true);
    try {
      const [data, sessions] = await Promise.all([fetchLeaderboard(mode), fetchAllSessions()]);
      if (requestId !== leaderboardRequestRef.current) return;
      setLeaderboard(data);
      setAllSessions(sessions);
    } catch {
      // keep existing leaderboard
    } finally {
      if (requestId === leaderboardRequestRef.current) setLoadingLeaderboard(false);
    }
  }, []);

  // Initial boot
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchGames();
        if (!active) return;
        setGames(list);
      } catch {
        if (!active) return;
        setInitError(t.app.initErrorFallback);
      } finally {
        if (active) setLoadingInit(false);
      }
    })();
    void loadProfiles();
    void loadLeaderboard('gridshot');
    return () => {
      active = false;
    };
  }, [loadProfiles, loadLeaderboard]);

  // Recalculate conversion
  useEffect(() => {
    if (games.length === 0) return;
    const validDpi = (dpi: number) => dpi >= 100 && dpi <= 32000;
    if (sourceSens <= 0 || sourceSens > 1000 || !validDpi(sourceDpi) || !validDpi(targetDpi)) {
      setConvertError(t.app.invalidSensDpi);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setConverting(true);
      setConvertError(null);
      try {
        const result = await convertSensitivityApi({
          sourceGameId,
          targetGameId,
          sourceSensitivity: sourceSens,
          sourceDpi,
          targetDpi
        });
        if (!cancelled) setConversion(result);
      } catch {
        if (!cancelled) {
          setConvertError(t.app.invalidSensDpi);
        }
      } finally {
        if (!cancelled) setConverting(false);
      }
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [games.length, sourceGameId, targetGameId, sourceSens, sourceDpi, targetDpi, t]);

  useEffect(() => {
    void loadLeaderboard(leaderboardMode);
  }, [leaderboardMode, loadLeaderboard]);

  const handleSwapGames = () => {
    const nextSens = conversion?.targetSensitivity ?? sourceSens;
    setSourceGameId(targetGameId);
    setTargetGameId(sourceGameId);
    setSourceDpi(targetDpi);
    setTargetDpi(sourceDpi);
    setSourceSens(nextSens);
  };

  const handleTrainOwnSens = (gameId: string, sens: number, dpi: number) => {
    // Same game and DPI on both sides: the arena uses the value exactly as typed
    setSourceGameId(gameId);
    setTargetGameId(gameId);
    setSourceSens(sens);
    setSourceDpi(dpi);
    setTargetDpi(dpi);
    setActivePlaylist(null);
    setActiveTab('arena');
  };

  const handleApplyProPreset = (preset: ProPlayerPreset) => {
    setSourceGameId(preset.gameId);
    setSourceDpi(preset.dpi);
    setSourceSens(preset.sens);
    setCrosshair(preset.crosshair);
    // If target game happens to be same as source, pick a complementary FPS or keep user's target DPI
    if (targetGameId === preset.gameId) {
      setTargetGameId(preset.gameId === 'valorant' ? 'cs2' : 'valorant');
    }
  };

  const handleSaveProfile = async (name: string) => {
    await createProfile({
      name,
      sourceGameId,
      targetGameId,
      sourceDpi,
      targetDpi,
      sourceSens,
      fov,
      crosshair
    });
    await loadProfiles();
  };

  const handleLoadProfile = (profile: SetupProfile) => {
    setSourceGameId(profile.sourceGameId);
    setTargetGameId(profile.targetGameId);
    setSourceDpi(profile.sourceDpi);
    setTargetDpi(profile.targetDpi);
    setSourceSens(profile.sourceSens);
    setFov(profile.fov);
    setCrosshair(profile.crosshair);
    setActiveTab('converter');
  };

  const handleDeleteProfile = async (id: number) => {
    try {
      await deleteProfile(id);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch {
      await loadProfiles();
    }
  };

  const handleToggleAmbient = () => {
    const next = !ambientOn;
    if (next && ambientVolume <= 0) {
      setAmbientVolume(0.2);
      soundEngine.setAmbientVolume(0.2);
    }
    setAmbientOn(next);
    soundEngine.setAmbientEnabled(next);
  };

  const handleAmbientVolumeChange = (nextVolume: number) => {
    const clamped = Math.min(1, Math.max(0, nextVolume));
    setAmbientVolume(clamped);
    if (clamped === 0 && ambientOn) {
      setAmbientOn(false);
      soundEngine.setAmbientEnabled(false);
    } else if (clamped > 0 && !ambientOn) {
      setAmbientOn(true);
      soundEngine.setAmbientEnabled(true);
    }
    soundEngine.setAmbientVolume(clamped);
  };

  const handleApplyAutoSens = (targetCm360: number) => {
    if (!conversion || targetCm360 <= 0) return;
    const factor = conversion.cmPer360 / targetCm360;
    setSourceSens((prev) => Math.max(0.0001, Math.round(prev * factor * 10000) / 10000));
  };

  const handleStartPlaylist = (playlist: WarmupPlaylist) => {
    setActivePlaylist(playlist);
    setPlaylistStepIdx(0);
    setActiveTab('arena');
  };

  const handleStartAutoSensTest = () => {
    const pl = WARMUP_PLAYLISTS.find((p) => p.id === 'auto-sens') ?? WARMUP_PLAYLISTS[0];
    handleStartPlaylist(pl);
  };

  const handleQuickPlayMode = (mode: TrainingMode) => {
    setActivePlaylist(null);
    setLastMode(mode);
    setActiveTab('arena');
  };

  const targetGame = games.find((g) => g.id === targetGameId);

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand brand-btn"
          onClick={() => setActiveTab('hub')}
          title={language === 'pt' ? 'Voltar ao início' : 'Back to home'}
        >
          <div className="brand-mark" aria-hidden="true">
            <LogoMark size={56} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1>ArcSight</h1>
            </div>
            <span>{t.brand.subtitle}</span>
          </div>
        </button>

        <nav className="main-nav" aria-label={t.nav.ariaLabel}>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'hub' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('hub')}
          >
            <Home size={16} />
            {t.nav.hub}
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'converter' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('converter')}
          >
            <SlidersHorizontal size={16} />
            {t.nav.converter}
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'arena' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('arena')}
          >
            <Crosshair size={16} />
            {t.nav.arena}
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'analytics' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 size={16} />
            {t.nav.profiles}
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'lab' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('lab')}
          >
            <Zap size={16} />
            {t.nav.viplab}
          </button>
        </nav>

        <div className="topbar-utils">
          {conversion && (
            <button
              type="button"
              className="loadout-pill"
              onClick={() => setActiveTab('converter')}
              title={language === 'pt' ? 'Setup ativo — clicar para editar' : 'Active loadout — click to edit'}
            >
              <span>{targetGame?.shortName ?? 'FPS'}</span>
              <strong>{conversion.targetSensitivity}</strong>
              <span>· {conversion.cmPer360} cm</span>
            </button>
          )}
          <div className={`ambient-control ${ambientOn && ambientVolume > 0 ? 'ambient-control-on' : ''}`}>
            <button
              type="button"
              className="ambient-toggle-btn"
              onClick={handleToggleAmbient}
              aria-pressed={ambientOn && ambientVolume > 0}
              title={ambientOn ? t.nav.ambientDisableTitle : t.nav.ambientEnableTitle}
            >
              {ambientOn && ambientVolume > 0 ? <Music size={15} /> : <VolumeX size={15} />}
            </button>
            <input
              type="range"
              className="ambient-slider"
              min={0}
              max={100}
              step={5}
              value={ambientOn ? Math.round(ambientVolume * 100) : 0}
              onChange={(e) => handleAmbientVolumeChange(Number(e.target.value) / 100)}
              aria-label={t.nav.ambientVolumeLabel}
              title={`${t.nav.ambientVolumeLabel}: ${ambientOn ? Math.round(ambientVolume * 100) : 0}%`}
            />
            <span className="ambient-pct">{ambientOn ? Math.round(ambientVolume * 100) : 0}%</span>
          </div>
          <div className="lang-switcher" role="group" aria-label={t.nav.languageLabel}>
            <Globe size={15} className="lang-switcher-icon" aria-hidden="true" />
            <button
              type="button"
              className={`lang-btn ${language === 'pt' ? 'lang-btn-active' : ''}`}
              onClick={() => setLanguage('pt')}
              aria-pressed={language === 'pt'}
            >
              PT
            </button>
            <button
              type="button"
              className={`lang-btn ${language === 'en' ? 'lang-btn-active' : ''}`}
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {loadingInit ? (
          <div className="card center-state">{t.app.loadingEngine}</div>
        ) : initError ? (
          <div className="card center-state alert-error" role="alert">
            {initError}
          </div>
        ) : (
          <>
            {activeTab === 'hub' && (
              <HomeHub
                targetGame={targetGame}
                conversion={conversion}
                sessions={allSessions}
                lastMode={lastMode}
                onStartPlaylist={handleStartPlaylist}
                onQuickPlayMode={handleQuickPlayMode}
                onApplyProPreset={handleApplyProPreset}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'converter' && (
              <ConverterPanel
                games={games}
                sourceGameId={sourceGameId}
                targetGameId={targetGameId}
                sourceSens={sourceSens}
                sourceDpi={sourceDpi}
                targetDpi={targetDpi}
                conversion={conversion}
                converting={converting}
                error={convertError}
                onChangeSourceGame={setSourceGameId}
                onChangeTargetGame={setTargetGameId}
                onChangeSourceSens={setSourceSens}
                onChangeSourceDpi={setSourceDpi}
                onChangeTargetDpi={setTargetDpi}
                onSwapGames={handleSwapGames}
                onApplyProPreset={handleApplyProPreset}
                onLaunchArena={() => setActiveTab('arena')}
                onTrainOwnSens={handleTrainOwnSens}
                onStartAutoSens={handleStartAutoSensTest}
                onSaveProfile={handleSaveProfile}
              />
            )}

            {activeTab === 'arena' && (
              <Suspense
                fallback={
                  <div className="card center-state">{t.app.loadingWebgl}</div>
                }
              >
                <Arena3D
                  targetGame={targetGame}
                  conversion={conversion}
                  fov={fov}
                  onChangeFov={setFov}
                  crosshair={crosshair}
                  initialMode={lastMode}
                  onChangeMode={setLastMode}
                  activePlaylist={activePlaylist}
                  playlistStepIdx={playlistStepIdx}
                  onAdvancePlaylist={() => setPlaylistStepIdx((i) => i + 1)}
                  onClearPlaylist={() => setActivePlaylist(null)}
                  onApplyAutoSens={handleApplyAutoSens}
                  onChangeCrosshair={setCrosshair}
                  onSessionSaved={() => void loadLeaderboard(leaderboardMode)}
                  onSaveSession={async (payload) => {
                    await saveAimSession(payload);
                  }}
                />
              </Suspense>
            )}

            {activeTab === 'lab' && <VipLab />}

            {activeTab === 'analytics' && (
              <div className="analytics-page">
                <div className="subtab-bar">
                  <button
                    type="button"
                    className={`nav-pill ${analyticsSubTab === 'overview' ? 'nav-pill-active' : ''}`}
                    onClick={() => setAnalyticsSubTab('overview')}
                  >
                    {language === 'pt' ? 'Evolução' : 'Progress'}
                  </button>
                  <button
                    type="button"
                    className={`nav-pill ${analyticsSubTab === 'leaderboard' ? 'nav-pill-active' : ''}`}
                    onClick={() => setAnalyticsSubTab('leaderboard')}
                  >
                    {language === 'pt' ? 'Perfis e ranking' : 'Profiles and Ranking'}
                  </button>
                </div>

                {analyticsSubTab === 'overview' ? (
                  <AnalyticsDashboard
                    sessions={allSessions}
                    currentCm360={conversion?.cmPer360 ?? 40}
                    currentGameShort={targetGame?.shortName ?? 'FPS'}
                    onApplyAutoSens={handleApplyAutoSens}
                    onStartAutoSensTest={handleStartAutoSensTest}
                  />
                ) : (
                  <ProfilesLeaderboard
                    games={games}
                    profiles={profiles}
                    leaderboard={leaderboard}
                    leaderboardMode={leaderboardMode}
                    loadingProfiles={loadingProfiles}
                    loadingLeaderboard={loadingLeaderboard}
                    onChangeLeaderboardMode={setLeaderboardMode}
                    onLoadProfile={handleLoadProfile}
                    onDeleteProfile={handleDeleteProfile}
                  />
                )}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="footer">
        <div className="footer-left">
          <span className="footer-disclaimer">
            {language === 'pt'
              ? 'O ArcSight é um projeto independente, sem ligação à State Space Labs (Aimlabs), Riot Games ou Valve.'
              : 'ArcSight is an independent project and is not affiliated with State Space Labs (Aimlabs), Riot Games, or Valve.'}
          </span>
        </div>
        <span className="footer-credits">
          {language === 'pt' ? 'Criado por' : 'Created by'} <strong>dlopes02</strong>
        </span>
      </footer>
    </div>
  );
}
export default App;
