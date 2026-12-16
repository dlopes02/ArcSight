import { useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Copy,
  Check,
  Crosshair,
  Gauge,
  Sparkles,
  Compass,
  RotateCcw,
  Crown
} from 'lucide-react';
import { PRO_PLAYER_PRESETS } from '../domain/proPresets';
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

const TIER_LABELS: Record<ConvertResult['profileTier'], { label: string; desc: string }> = {
  low: { label: 'Low Sens (Precisão)', desc: 'Ideal para controle fino e micro-ajustes com braço.' },
  medium: { label: 'Medium Sens (Híbrido)', desc: 'Equilíbrio entre flicks rápidos e estabilidade.' },
  high: { label: 'High Sens (Ágil)', desc: 'Movimentação rápida de pulso para jogos frenéticos.' },
  'ultra-high': { label: 'Ultra-High Sens', desc: 'Giro 360° extremamente curto; exige pulso firme.' }
};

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
  onSaveProfile
}: ConverterPanelProps) {
  const [copied, setCopied] = useState(false);
  const [activeProId, setActiveProId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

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
      setSaveMessage('Perfil salvo com sucesso!');
      window.setTimeout(() => setSaveMessage(null), 2500);
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Erro ao salvar perfil');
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
      {/* VIP Pro Players Preset Strip */}
      <section className="card pro-strip-card" aria-label="Setups de Pro Players">
        <div className="pro-strip-header">
          <div>
            <span className="eyebrow vip-eyebrow">
              <Crown size={13} /> PRESETS VIP · PRO PLAYERS OFICIAIS
            </span>
            <h3>Testar Setup &amp; Mira de Pros com 1 Clique</h3>
          </div>
          <span className="vip-tag">PRO EDITION</span>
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
                <span className="pro-game-pill">{pro.gameId.toUpperCase()}</span>
              </div>
              <span className="pro-team">{pro.team}</span>
              <div className="pro-specs">
                <span>
                  {pro.dpi} DPI · Sens {pro.sens}
                </span>
                <span className="pro-cm">{pro.cm360} cm/360°</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Main 2-column converter */}
      <section className="converter-grid" aria-label="Conversor de Sensibilidade FPS">
        {/* Left column: inputs */}
        <div className="card">
          <div className="card-header">
            <div>
              <span className="eyebrow">CONFIGURAÇÃO DE ORIGEM &amp; DESTINO</span>
              <h2>Sincronizar Sensibilidade</h2>
            </div>
            <button
              type="button"
              className="btn-ghost"
              onClick={onSwapGames}
              aria-label="Inverter jogo de origem e destino"
              title="Inverter jogos"
            >
              <ArrowLeftRight size={16} />
              Inverter
            </button>
          </div>

          <div className="game-selectors">
            <label className="field">
              <span>Jogo de Origem</span>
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
              {sourceGame && <small className="field-hint">{sourceGame.notes}</small>}
            </label>

            <label className="field">
              <span>Jogo de Destino</span>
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
              {targetGame && <small className="field-hint">{targetGame.notes}</small>}
            </label>
          </div>

          <div className="inputs-row">
            <label className="field">
              <span>Sensibilidade Atual ({sourceGame?.shortName ?? 'Origem'})</span>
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
              <span>FOV da Arena 3D ({fov}°)</span>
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
              <label htmlFor="source-dpi">DPI Origem</label>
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
              <label htmlFor="target-dpi">DPI Destino</label>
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
              <span className="eyebrow">SENSIBILIDADE CONVERTIDA</span>
              <h2>{targetGame?.name ?? 'Destino'}</h2>
            </div>
            {conversion && (
              <span className={`tier-badge tier-${conversion.profileTier}`}>
                {TIER_LABELS[conversion.profileTier].label}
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
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
          </div>

          {conversion && (
            <>
              <div className="metrics-grid">
                <div className="metric-box">
                  <span className="metric-label">Distância 360°</span>
                  <strong className="metric-val">{conversion.cmPer360} cm</strong>
                  <small>{conversion.inPer360} pol/360°</small>
                </div>
                <div className="metric-box">
                  <span className="metric-label">eDPI ({targetGame?.shortName})</span>
                  <strong className="metric-val">{conversion.targetEdpi}</strong>
                  <small>Origem: {conversion.sourceEdpi}</small>
                </div>
                <div className="metric-box">
                  <span className="metric-label">ADS / Sniper 1:1</span>
                  <strong className="metric-val">0.8189x</strong>
                  <small>{(conversion.cmPer360 / 0.8189).toFixed(1)} cm em Zoom</small>
                </div>
              </div>

              <div className="mousepad-meter">
                <div className="meter-labels">
                  <span>
                    <Gauge size={14} /> Escala no Mousepad (cm/360°)
                  </span>
                  <span>{TIER_LABELS[conversion.profileTier].desc}</span>
                </div>
                <div className="meter-track">
                  <div className="meter-fill" style={{ width: `${cmProgress}%` }} />
                </div>
                <div className="meter-ticks">
                  <span>10cm (Rápida)</span>
                  <span>35cm (Média)</span>
                  <span>70cm+ (Lenta)</span>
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
            Testar esta Sensibilidade na Arena 3D
          </button>

          <form className="save-profile-form" onSubmit={handleSave}>
            <input
              type="text"
              placeholder="Nome do perfil (ex: Meu Setup CS2 800 DPI)"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              maxLength={60}
              aria-label="Nome do perfil para salvar"
            />
            <button
              type="submit"
              className="btn-secondary"
              disabled={saving || !profileName.trim() || !conversion}
            >
              <BookmarkPlus size={16} />
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </form>
          {saveMessage && <p className="save-feedback">{saveMessage}</p>}
        </div>
      </section>

      {/* VIP PSA Sensitivity Finder */}
      <section className="card psa-card" aria-label="Assistente PSA Descobridor de Sensibilidade">
        <div className="psa-header">
          <div>
            <span className="eyebrow vip-eyebrow">
              <Compass size={13} /> MÉTODO PSA · CALIBRAÇÃO MUSCULAR VIP
            </span>
            <h3>Não sabes qual é a tua sensibilidade ideal? Descobre em 6 passos</h3>
          </div>
          {!psaOpen ? (
            <button type="button" className="btn-secondary" onClick={startPsaFromCurrent}>
              <Sparkles size={16} />
              Iniciar Calibração PSA
            </button>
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
              Recomeçar
            </button>
          )}
        </div>

        {psaOpen && (
          <div className="psa-body">
            {!psaDone ? (
              <>
                <p className="psa-desc">
                  Passo <strong>{psaStep + 1} de {PSA_STEPS.length}</strong> ({sourceGame?.name}):
                  Testa as duas opções na Arena 3D e escolhe a que sentires mais natural nos flicks!
                </p>
                <div className="psa-choices">
                  <div className="psa-option">
                    <span className="eyebrow">OPÇÃO A · MAIS CONTROLADA (BAIXA)</span>
                    <strong className="psa-val">{psaLow}</strong>
                    <div className="psa-actions">
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => testPsaInArena(psaLow)}
                      >
                        <Crosshair size={14} /> Testar 3D
                      </button>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => choosePsaOption(psaLow)}
                      >
                        Prefiro Esta
                      </button>
                    </div>
                  </div>

                  <div className="psa-option">
                    <span className="eyebrow">OPÇÃO B · MAIS RÁPIDA (ALTA)</span>
                    <strong className="psa-val">{psaHigh}</strong>
                    <div className="psa-actions">
                      <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => testPsaInArena(psaHigh)}
                      >
                        <Crosshair size={14} /> Testar 3D
                      </button>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => choosePsaOption(psaHigh)}
                      >
                        Prefiro Esta
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="psa-finish">
                <span className="eyebrow vip-eyebrow">CALIBRAÇÃO CONCLUÍDA!</span>
                <h4>
                  A tua sensibilidade natural ideal em {sourceGame?.name} é{' '}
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
                    Treinar Agora com {psaBase} na Arena 3D
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
