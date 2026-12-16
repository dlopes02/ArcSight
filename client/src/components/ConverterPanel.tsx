import { useState } from 'react';
import { ArrowLeftRight, BookmarkPlus, Copy, Check, Crosshair, Gauge } from 'lucide-react';
import type { ConvertResult, GameDefinition } from '../types';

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
  onLaunchArena: () => void;
  onSaveProfile: (name: string) => Promise<void>;
}

const DPI_PRESETS = [400, 800, 1600, 3200];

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
  onLaunchArena,
  onSaveProfile
}: ConverterPanelProps) {
  const [copied, setCopied] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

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

  // Visual gauge for mousepad cm/360° (clamped 5cm..80cm)
  const cmProgress = conversion
    ? Math.min(100, Math.max(6, (conversion.cmPer360 / 80) * 100))
    : 50;

  return (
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
              onChange={(e) => onChangeSourceGame(e.target.value)}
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
              onChange={(e) => onChangeSourceSens(parseFloat(e.target.value) || 0)}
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

      {/* Right column: converted output + CTA */}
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
                <span className="metric-label">Rotação / Count</span>
                <strong className="metric-val">{conversion.degreesPerCount.toFixed(4)}°</strong>
                <small>Precisão 1:1 na Arena</small>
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
  );
}
