import { useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Copy,
  Check,
  Crosshair,
  Gauge,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { PRO_GAME_BADGES, PRO_PLAYER_PRESETS } from '../domain/proPresets';
import {
  CS2_AWP_FOV_RATIO,
  CS2_ZOOM_RATIO_1_1,
  SCOPE_PRESETS,
  computeAdsMultiplier,
  getAspectRatioNote,
  type AspectRatioMode,
  type MdvMethod
} from '../domain/adsConverter';
import { useLanguage } from '../i18n/LanguageContext';
import { OwnSensCard } from './OwnSensCard';
import type { ConvertResult, GameDefinition, ProPlayerPreset } from '../types';

interface ConverterPanelProps {
  games: GameDefinition[];
  sourceGameId: string;
  targetGameId: string;
  sourceSens: number;
  sourceDpi: number;
  targetDpi: number;
  fov: number;
  conversion: ConvertResult | null;
  converting: boolean;
  error: string | null;
  onChangeSourceGame: (id: string) => void;
  onChangeTargetGame: (id: string) => void;
  onChangeSourceSens: (val: number) => void;
  onChangeSourceDpi: (val: number) => void;
  onChangeTargetDpi: (val: number) => void;
  onChangeFov: (val: number) => void;
  onSwapGames: () => void;
  onApplyProPreset: (preset: ProPlayerPreset) => void;
  onLaunchArena: () => void;
  onTrainOwnSens: (gameId: string, sens: number, dpi: number) => void;
  onStartAutoSens?: () => void;
  onSaveProfile: (name: string) => Promise<void>;
}

const DPI_PRESETS = [400, 800, 1600, 3200];

const PSA_STEPS: Array<[number, number]> = [
  [0.5, 1.5],
  [0.6, 1.4],
  [0.7, 1.3],
  [0.8, 1.2],
  [0.9, 1.1],
  [0.95, 1.05]
];

export function ConverterPanel({
  games,
  sourceGameId,
  targetGameId,
  sourceSens,
  sourceDpi,
  targetDpi,
  fov,
  conversion,
  converting,
  error,
  onChangeSourceGame,
  onChangeTargetGame,
  onChangeSourceSens,
  onChangeSourceDpi,
  onChangeTargetDpi,
  onChangeFov,
  onSwapGames,
  onApplyProPreset,
  onLaunchArena,
  onTrainOwnSens,
  onStartAutoSens,
  onSaveProfile
}: ConverterPanelProps) {
  const { language, t } = useLanguage();
  const pt = language === 'pt';
  const [copied, setCopied] = useState(false);
  const [activeProId, setActiveProId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // ADS / Scope & Aspect Ratio state
  const [aspectMode, setAspectMode] = useState<AspectRatioMode>('16:9');
  const [mdvMethod, setMdvMethod] = useState<MdvMethod>('mdv0');
  const [selectedScopeId, setSelectedScopeId] = useState<string>(SCOPE_PRESETS[0].id);

  // VIP PSA Sensitivity Finder state
  const [psaOpen, setPsaOpen] = useState(false);
  const [psaBase, setPsaBase] = useState<number>(() => (sourceSens > 0 ? sourceSens : 0.35));
  const [psaStep, setPsaStep] = useState(0);

  const sourceGame = games.find((g) => g.id === sourceGameId);
  const targetGame = games.find((g) => g.id === targetGameId);

  const handleCopySens = async () => {
    if (!conversion) return;
    try {
      await navigator.clipboard.writeText(String(conversion.targetSensitivity));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSelectPro = (preset: ProPlayerPreset) => {
    setActiveProId(preset.id);
    onApplyProPreset(preset);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      await onSaveProfile(profileName.trim());
      setProfileName('');
      setSaveMessage(t.converter.saveSuccess);
      window.setTimeout(() => setSaveMessage(null), 2500);
    } catch {
      setSaveMessage(t.converter.saveErrorFallback);
    } finally {
      setSaving(false);
    }
  };

  // PSA calculations
  const currentMultipliers = PSA_STEPS[Math.min(psaStep, PSA_STEPS.length - 1)];
  const psaLow = Math.round(psaBase * currentMultipliers[0] * 10000) / 10000;
  const psaHigh = Math.round(psaBase * currentMultipliers[1] * 10000) / 10000;
  const psaDone = psaStep >= PSA_STEPS.length;

  const startPsaFromCurrent = () => {
    setPsaBase(sourceSens > 0 ? sourceSens : 0.35);
    setPsaStep(0);
    setPsaOpen(true);
  };

  const choosePsaOption = (chosenVal: number) => {
    const nextBase = Math.round(((psaBase + chosenVal) / 2) * 10000) / 10000;
    setPsaBase(nextBase);
    setPsaStep((prev) => prev + 1);
    onChangeSourceSens(nextBase);
  };

  const testPsaInArena = (candidateVal: number) => {
    onChangeSourceSens(candidateVal);
    onLaunchArena();
  };

  const cmProgress = conversion
    ? Math.min(100, Math.max(6, (conversion.cmPer360 / 80) * 100))
    : 50;

  return (
    <div className="converter-stack">
      <OwnSensCard
        games={games}
        gameId={targetGameId}
        sens={conversion?.targetSensitivity}
        dpi={targetDpi}
        onTrain={onTrainOwnSens}
      />

      {/* VIP Pro Players Preset Strip */}
      <section className="card pro-strip-card" aria-label={t.converter.proSectionAria}>
        <div className="pro-strip-header">
          <div>
            <h3>{t.converter.proTitle}</h3>
          </div>
        </div>

        <div className="pro-grid">
          {PRO_PLAYER_PRESETS.map((pro) => (
            <button
              key={pro.id}
              type="button"
              className={`pro-card ${activeProId === pro.id ? 'pro-card-active' : ''}`}
              onClick={() => handleSelectPro(pro)}
            >
              <div className="pro-card-top">
                <strong>{pro.player}</strong>
                <span className="pro-game-pill">{PRO_GAME_BADGES[pro.gameId] ?? pro.gameId.toUpperCase()}</span>
              </div>
              <span className="pro-team">{pro.team}</span>
              <div className="pro-specs">
                <div className="pro-chip-specs">
                  <span>{pro.dpi} DPI</span>
                  <span>Sens {pro.sens}</span>
                </div>
                <span className="pro-cm">{pro.cm360} cm/360°</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Main 2-column converter */}
      <section className="converter-grid" aria-label={t.converter.converterSectionAria}>
        {/* Left column: inputs */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2>{t.converter.setupTitle}</h2>
            </div>
            <button
              type="button"
              className="btn-ghost"
              onClick={onSwapGames}
              aria-label={t.converter.swapAria}
              title={t.converter.swapTitle}
            >
              <ArrowLeftRight size={16} />
              {t.converter.swapBtn}
            </button>
          </div>

          <div className="game-selectors">
            <label className="field">
              <span>{t.converter.sourceGame}</span>
              <select
                value={sourceGameId}
                onChange={(e) => {
                  setActiveProId(null);
                  onChangeSourceGame(e.target.value);
                }}
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              {sourceGame && (
                <small className="field-hint">{t.gamesNotes[sourceGame.id] ?? sourceGame.notes}</small>
              )}
            </label>

            <label className="field">
              <span>{t.converter.targetGame}</span>
              <select
                value={targetGameId}
                onChange={(e) => onChangeTargetGame(e.target.value)}
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              {targetGame && (
                <small className="field-hint">{t.gamesNotes[targetGame.id] ?? targetGame.notes}</small>
              )}
            </label>
          </div>

          <div className="inputs-row">
            <label className="field">
              <span>
                {t.converter.currentSens} ({sourceGame?.shortName ?? t.converter.originFallback})
              </span>
              <input
                type="number"
                step="0.001"
                min="0.001"
                max="500"
                value={Number.isNaN(sourceSens) ? '' : sourceSens}
                onChange={(e) => {
                  setActiveProId(null);
                  onChangeSourceSens(parseFloat(e.target.value) || 0);
                }}
              />
            </label>

            <label className="field">
              <span>
                {t.converter.arenaFov} ({fov}°)
              </span>
              <input
                type="range"
                min={70}
                max={120}
                step={1}
                value={fov}
                onChange={(e) => onChangeFov(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="inputs-row">
            <div className="field">
              <label htmlFor="source-dpi">{t.converter.sourceDpi}</label>
              <input
                id="source-dpi"
                type="number"
                min={100}
                max={32000}
                step={50}
                value={sourceDpi}
                onChange={(e) => onChangeSourceDpi(Number(e.target.value) || 800)}
              />
              <div className="chip-row">
                {DPI_PRESETS.map((dpi) => (
                  <button
                    key={`src-${dpi}`}
                    type="button"
                    className={`chip ${sourceDpi === dpi ? 'chip-active' : ''}`}
                    onClick={() => onChangeSourceDpi(dpi)}
                  >
                    {dpi}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="target-dpi">{t.converter.targetDpi}</label>
              <input
                id="target-dpi"
                type="number"
                min={100}
                max={32000}
                step={50}
                value={targetDpi}
                onChange={(e) => onChangeTargetDpi(Number(e.target.value) || 800)}
              />
              <div className="chip-row">
                {DPI_PRESETS.map((dpi) => (
                  <button
                    key={`tgt-${dpi}`}
                    type="button"
                    className={`chip ${targetDpi === dpi ? 'chip-active' : ''}`}
                    onClick={() => onChangeTargetDpi(dpi)}
                  >
                    {dpi}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}
        </div>

        {/* Right column: converted output + ADS + CTA */}
        <div className="card result-card">
          <div className="card-header">
            <div>
              <span className="eyebrow">{t.converter.convertedEyebrow}</span>
              <h2>{targetGame?.name ?? t.converter.targetFallback}</h2>
            </div>
            {conversion && (
              <span className={`tier-badge tier-${conversion.profileTier}`}>
                {t.converter.tiers[conversion.profileTier].label}
              </span>
            )}
          </div>

          <div className="hero-sens">
            <div className="hero-sens-value">
              {converting ? '...' : conversion ? conversion.targetSensitivity : '—'}
            </div>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleCopySens}
              disabled={!conversion}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? t.converter.copied : t.converter.copy}
            </button>
          </div>

          {conversion && (
            <>
              <div
                className="metrics-grid"
                style={
                  targetGame?.id === 'cs2'
                    ? undefined
                    : { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }
                }
              >
                <div className="metric-box">
                  <span className="metric-label">{t.converter.dist360}</span>
                  <strong className="metric-val">{conversion.cmPer360} cm</strong>
                  <small>
                    {conversion.inPer360} {t.converter.inPer360}
                  </small>
                </div>
                <div className="metric-box">
                  <span className="metric-label">
                    {t.converter.edpiLabel} ({targetGame?.shortName})
                  </span>
                  <strong className="metric-val">{conversion.targetEdpi}</strong>
                  <small>
                    {t.converter.sourcePrefix}: {conversion.sourceEdpi}
                  </small>
                </div>
                {targetGame?.id === 'cs2' && (
                  <div className="metric-box">
                    <span className="metric-label">{t.converter.adsLabel}</span>
                    <strong className="metric-val">{CS2_ZOOM_RATIO_1_1}x</strong>
                    <small>
                      {(conversion.cmPer360 / (CS2_ZOOM_RATIO_1_1 * CS2_AWP_FOV_RATIO)).toFixed(1)}{' '}
                      {t.converter.cmZoomed}
                    </small>
                  </div>
                )}
              </div>

              <div className="mousepad-meter">
                <div className="meter-labels">
                  <span>
                    <Gauge size={14} /> {t.converter.mousepadScale}
                  </span>
                  <span>{t.converter.tiers[conversion.profileTier].desc}</span>
                </div>
                <div className="meter-track">
                  <div className="meter-fill" style={{ width: `${cmProgress}%` }} />
                </div>
                <div className="meter-ticks">
                  <span>{t.converter.tickFast}</span>
                  <span>{t.converter.tickMedium}</span>
                  <span>{t.converter.tickSlow}</span>
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            className="btn-primary btn-lg"
            onClick={onLaunchArena}
            disabled={!conversion}
          >
            <Crosshair size={18} />
            {t.converter.launchArena}
          </button>

          <form className="save-profile-form" onSubmit={handleSave}>
            <input
              type="text"
              placeholder={t.converter.profilePlaceholder}
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              maxLength={60}
              aria-label={t.converter.profileAria}
            />
            <button
              type="submit"
              className="btn-secondary"
              disabled={saving || !profileName.trim() || !conversion}
            >
              <BookmarkPlus size={16} />
              {saving ? t.converter.saving : t.converter.save}
            </button>
          </form>
          {saveMessage && <p className="save-feedback">{saveMessage}</p>}
        </div>
      </section>

      {/* VIP PSA Sensitivity Finder */}
      <section className="card psa-card" aria-label={t.converter.psaAria}>
        <div className="psa-header">
          <div>
            <h3>{t.converter.psaTitle}</h3>
          </div>
          {!psaOpen ? (
            <div className="psa-header-actions">
              {onStartAutoSens && (
                <button type="button" className="btn-primary" onClick={onStartAutoSens}>
                  <Crosshair size={16} />
                  {pt ? 'Medir na arena (60 s)' : 'Measure in Arena (60 s)'}
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={startPsaFromCurrent}>
                <Sparkles size={16} />
                {t.converter.psaStart}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setPsaBase(sourceSens > 0 ? sourceSens : 0.35);
                setPsaStep(0);
              }}
            >
              <RotateCcw size={14} />
              {t.converter.psaRestart}
            </button>
          )}
        </div>

        {psaOpen && (
          <div className="psa-body">
            {!psaDone ? (
              <>
                <p className="psa-desc">
                  {t.converter.psaStepOf(
                    psaStep + 1,
                    PSA_STEPS.length,
                    sourceGame?.name ?? t.converter.originFallback
                  )}
                </p>
                <div className="psa-choices">
                  <div className="psa-option">
                    <span className="eyebrow">{t.converter.psaOptionA}</span>
                    <strong className="psa-val">{psaLow}</strong>
                    <div className="psa-actions">
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => testPsaInArena(psaLow)}
                      >
                        <Crosshair size={14} /> {t.converter.psaTest3d}
                      </button>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => choosePsaOption(psaLow)}
                      >
                        {t.converter.psaPrefer}
                      </button>
                    </div>
                  </div>

                  <div className="psa-option">
                    <span className="eyebrow">{t.converter.psaOptionB}</span>
                    <strong className="psa-val">{psaHigh}</strong>
                    <div className="psa-actions">
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => testPsaInArena(psaHigh)}
                      >
                        <Crosshair size={14} /> {t.converter.psaTest3d}
                      </button>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => choosePsaOption(psaHigh)}
                      >
                        {t.converter.psaPrefer}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="psa-finish">
                <span className="eyebrow vip-eyebrow">{t.converter.psaDoneEyebrow}</span>
                <h4>
                  {t.converter.psaDoneTitle(sourceGame?.name ?? t.converter.originFallback)}{' '}
                  <span className="accent mono">{psaBase}</span>
                </h4>
                <div className="psa-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      onChangeSourceSens(psaBase);
                      onLaunchArena();
                    }}
                  >
                    <Crosshair size={16} />
                    {t.converter.psaTrainNow(psaBase)}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ADS / Scope & 4:3 Stretched Card */}
      <section className="card ads-card">
        <div className="card-header">
          <div className="card-title-group">
            <Crosshair size={18} className="accent-cyan" />
            <h3>{pt ? 'ADS, zoom e proporção de ecrã' : 'ADS, Scope and Aspect Ratio'}</h3>
          </div>
          <span className="pill-soft">MDV 0% / 133%</span>
        </div>

        <div className="ads-grid">
          <div className="field">
            <label htmlFor="scope-select">{pt ? 'Mira ou zoom' : 'Scope / Zoom Preset'}</label>
            <select
              id="scope-select"
              value={selectedScopeId}
              onChange={(e) => setSelectedScopeId(e.target.value)}
            >
              {SCOPE_PRESETS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>{pt ? 'Método (monitor distance)' : 'Monitor Distance Method'}</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${mdvMethod === 'mdv0' ? 'seg-btn-active' : ''}`}
                onClick={() => setMdvMethod('mdv0')}
              >
                MDV 0% (focal)
              </button>
              <button
                type="button"
                className={`seg-btn ${mdvMethod === 'mdv133' ? 'seg-btn-active' : ''}`}
                onClick={() => setMdvMethod('mdv133')}
              >
                MDV 133% (CS2)
              </button>
            </div>
          </div>

          <div className="field">
            <label>{pt ? 'Proporção de ecrã' : 'Aspect Ratio'}</label>
            <div className="segmented-control">
              {(['16:9', '16:10', '4:3-stretched'] as AspectRatioMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`seg-btn ${aspectMode === mode ? 'seg-btn-active' : ''}`}
                  onClick={() => setAspectMode(mode)}
                >
                  {mode === '4:3-stretched' ? (pt ? '4:3 esticado' : '4:3 Stretched') : mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {(() => {
          const scope = SCOPE_PRESETS.find((s) => s.id === selectedScopeId) ?? SCOPE_PRESETS[0];
          const mult = computeAdsMultiplier(scope.hipFov, scope.adsFov, mdvMethod, scope.gameId);
          const adsCm = conversion ? conversion.cmPer360 / mult : 0;
          const aspectNote = getAspectRatioNote(aspectMode);
          return (
            <div className="metrics-grid">
              <div className="metric-box">
                <span>{pt ? 'Multiplicador ADS/zoom' : 'ADS/Zoom Multiplier'}</span>
                <strong className="accent-cyan">{mult.toFixed(3)}x</strong>
              </div>
              <div className="metric-box">
                <span>{pt ? 'cm/360° com zoom' : 'Scoped cm/360°'}</span>
                <strong>{conversion ? `${adsCm.toFixed(1)} cm` : '—'}</strong>
              </div>
              <div className="metric-box">
                <span>{pt ? 'Velocidade visual' : 'Visual Speed'}</span>
                <strong>{Math.round(aspectNote.horizontalSpeedFactor * 100)}%</strong>
              </div>
              <div className="metric-box">
                <span>{pt ? 'm_yaw equivalente no CS2' : 'Equivalent CS2 m_yaw'}</span>
                <strong>{aspectNote.recommendedMyaw}</strong>
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}
