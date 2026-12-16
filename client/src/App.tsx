import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Crosshair, Music, SlidersHorizontal, Trophy } from 'lucide-react';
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

const Arena3D = lazy(() =>
  import('./components/Arena3D').then((m) => ({ default: m.Arena3D }))
);
import type {
  AimSession,
  ConvertResult,
  CrosshairConfig,
  GameDefinition,
  SetupProfile,
  TrainingMode
} from './types';

type ActiveTab = 'converter' | 'arena' | 'profiles';

export function App() {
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
            : 'Não foi possível conectar à API do ArcSight.'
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

  // Recalculate conversion via backend API with tiny debounce
  useEffect(() => {
    if (games.length === 0) return;
    if (sourceSens <= 0 || sourceDpi < 100 || targetDpi < 100) {
      setConvertError('Informe uma sensibilidade positiva e DPI entre 100 e 32000.');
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
          setConvertError(err instanceof Error ? err.message : 'Erro ao converter sensibilidade.');
        }
      } finally {
        if (!cancelled) setConverting(false);
      }
    }, 120);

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
            <h1>ArcSight</h1>
            <span>FPS SENSITIVITY ENGINE &amp; 3D AIM ARENA</span>
          </div>
        </div>

        <nav className="main-nav" aria-label="Navegação principal">
          <button
            type="button"
            className={`nav-pill ${activeTab === 'converter' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('converter')}
          >
            <SlidersHorizontal size={16} />
            Conversor
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'arena' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('arena')}
          >
            <Crosshair size={16} />
            Arena 3D
          </button>
          <button
            type="button"
            className={`nav-pill ${activeTab === 'profiles' ? 'nav-pill-active' : ''}`}
            onClick={() => setActiveTab('profiles')}
          >
            <Trophy size={16} />
            Perfis &amp; Ranking
          </button>
          <button
            type="button"
            className={`nav-pill ${ambientOn ? 'nav-pill-ambient' : ''}`}
            onClick={handleToggleAmbient}
            aria-pressed={ambientOn}
            title={ambientOn ? 'Desativar som ambiente de fundo' : 'Ativar som ambiente de fundo'}
          >
            <Music size={15} />
            {ambientOn ? 'Ambiente: ON' : 'Ambiente: OFF'}
          </button>
        </nav>
      </header>

      <main className="main-content">
        {loadingInit ? (
          <div className="card center-state">Carregando engine do ArcSight...</div>
        ) : initError ? (
          <div className="card center-state alert-error" role="alert">
            {initError} — verifique se o backend está rodando em <code>http://localhost:3001</code>.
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
                onLaunchArena={() => setActiveTab('arena')}
                onSaveProfile={handleSaveProfile}
              />
            )}

            {activeTab === 'arena' && (
              <Suspense
                fallback={
                  <div className="card center-state">Inicializando motor WebGL 3D...</div>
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
        <span>ArcSight · Precisão 1:1 via Three.js + Pointer Lock API + Web Audio</span>
        <a href="https://github.com/dlopes02/arcsight" target="_blank" rel="noreferrer">
          GitHub · dlopes02/arcsight
        </a>
      </footer>
    </div>
  );
}
export default App;
