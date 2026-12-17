import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Crosshair, Crown, Globe, Music, SlidersHorizontal, Trophy, Zap } from 'lucide-react';
import { useLanguage } from './i18n/LanguageContext';
import { soundEngine } from './engine/sound';
import { loadAppSettings, saveAppSettings } from './utils/storage';
import {
  convertSensitivityApi,
  createProfile,
  deleteProfile,
  fetchGames,
  fetchLeaderboard,
  fetchProfiles,
  saveAimSession
} from './api/client';
import { ConverterPanel } from './components/ConverterPanel';
import { ProfilesLeaderboard } from './components/ProfilesLeaderboard';
import { VipLab } from './components/VipLab';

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

type ActiveTab = 'converter' | 'arena' | 'viplab' | 'profiles';

export function App() {
  const { language, setLanguage, t } = useLanguage();
  const [initialSettings] = useState(() => loadAppSettings());
  const [activeTab, setActiveTab] = useState<ActiveTab>('converter');
  const [ambientOn, setAmbientOn] = useState(initialSettings.ambientOn);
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
      ambientOn
    });
  }, [sourceGameId, targetGameId, sourceSens, sourceDpi, targetDpi, fov, crosshair, ambientOn]);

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

  const loadLeaderboard = useCallback(async (mode: TrainingMode) => {
    setLoadingLeaderboard(true);
    try {
      const data = await fetchLeaderboard(mode);
      setLeaderboard(data);
    } catch {
      // keep existing leaderboard
    } finally {
      setLoadingLeaderboard(false);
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
      } catch (err) {
        if (!active) return;
        setInitError(
          err instanceof Error
            ? err.message
            : t.app.initErrorFallback
        );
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
    if (sourceSens <= 0 || sourceDpi < 100 || targetDpi < 100) {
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
      } catch (err) {
        if (!cancelled) {
          setConvertError(err instanceof Error ? err.message : t.app.convertErrorFallback);
        }
      } finally {
        if (!cancelled) setConverting(false);
      }
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [games.length, sourceGameId, targetGameId, sourceSens, sourceDpi, targetDpi]);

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
    await deleteProfile(id);
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleAmbient = () => {
    const next = !ambientOn;
    setAmbientOn(next);
    soundEngine.setAmbientEnabled(next);
  };

  const targetGame = games.find((g) => g.id === targetGameId);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Crosshair size={20} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1>ArcSight</h1>
              <span className="vip-crown-pill">
                <Crown size={11} /> VIP
              </span>
            </div>
            <span>{t.brand.subtitle}</span>
          </div>
        </div>

        <nav className="main-nav" aria-label={t.nav.ariaLabel}>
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
            className={`nav-pill ${activeTab === 'viplab' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('viplab')}
          >
            <Zap size={16} />
            {t.nav.viplab}
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'profiles' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('profiles')}
          >
            <Trophy size={16} />
            {t.nav.profiles}
          </button>
          <button
            type="button"
            className={`nav-pill ${ambientOn ? 'nav-pill-ambient' : ''}`}
            onClick={handleToggleAmbient}
            aria-pressed={ambientOn}
            title={ambientOn ? t.nav.ambientDisableTitle : t.nav.ambientEnableTitle}
          >
            <Music size={15} />
            {ambientOn ? t.nav.ambientOn : t.nav.ambientOff}
          </button>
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
        </nav>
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
            {activeTab === 'converter' && (
              <ConverterPanel
                games={games}
                sourceGameId={sourceGameId}
                targetGameId={targetGameId}
                sourceSens={sourceSens}
                sourceDpi={sourceDpi}
                targetDpi={targetDpi}
                fov={fov}
                conversion={conversion}
                converting={converting}
                error={convertError}
                onChangeSourceGame={setSourceGameId}
                onChangeTargetGame={setTargetGameId}
                onChangeSourceSens={setSourceSens}
                onChangeSourceDpi={setSourceDpi}
                onChangeTargetDpi={setTargetDpi}
                onChangeFov={setFov}
                onSwapGames={handleSwapGames}
                onApplyProPreset={handleApplyProPreset}
                onLaunchArena={() => setActiveTab('arena')}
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
                  crosshair={crosshair}
                  onChangeCrosshair={setCrosshair}
                  onSessionSaved={() => void loadLeaderboard(leaderboardMode)}
                  onSaveSession={async (payload) => {
                    await saveAimSession(payload);
                  }}
                />
              </Suspense>
            )}

            {activeTab === 'viplab' && <VipLab />}

            {activeTab === 'profiles' && (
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
          </>
        )}
      </main>

      <footer className="footer">
        <span>{t.app.footerText}</span>
        <a href="https://github.com/dlopes02/arcsight" target="_blank" rel="noreferrer">
          GitHub · dlopes02/arcsight
        </a>
      </footer>
    </div>
  );
}
export default App;
