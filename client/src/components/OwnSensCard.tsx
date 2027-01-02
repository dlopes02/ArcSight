import { useState } from 'react';
import { Crosshair } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { GameDefinition } from '../types';

interface OwnSensCardProps {
  games: GameDefinition[];
  /** Setup in use, shown until the player types something else */
  gameId: string;
  sens: number | undefined;
  dpi: number;
  onTrain: (gameId: string, sens: number, dpi: number) => void;
}

/** Train with a sensitivity the player already knows, with no conversion. */
export function OwnSensCard({ games, gameId, sens, dpi, onTrain }: OwnSensCardProps) {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const [draft, setDraft] = useState<{ gameId?: string; sens?: string; dpi?: string }>({});

  const shownGameId = draft.gameId ?? gameId;
  const shownSens = draft.sens ?? (sens ? String(sens) : '');
  const shownDpi = draft.dpi ?? String(dpi);

  const game = games.find((g) => g.id === shownGameId);
  const sensValue = Number(shownSens);
  const dpiValue = Number(shownDpi);
  const sensOk = sensValue > 0 && sensValue <= 1000;
  const dpiOk = Number.isInteger(dpiValue) && dpiValue >= 100 && dpiValue <= 32000;
  const cm360 = game && sensOk && dpiOk ? (360 / (sensValue * game.yaw) / dpiValue) * 2.54 : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cm360 === null) return;
    onTrain(shownGameId, sensValue, dpiValue);
  };

  return (
    <section className="card" aria-label={pt ? 'Treinar com a tua sensibilidade' : 'Train with your sensitivity'}>
      <div className="card-header">
        <div>
          <h2>{pt ? 'Treinar com a tua sensibilidade' : 'Train with your sensitivity'}</h2>
        </div>
        <span className="pill-soft">{cm360 !== null ? `${cm360.toFixed(2)} cm/360°` : '—'}</span>
      </div>

      <form className="own-sens-form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>{pt ? 'Jogo' : 'Game'}</span>
          <select
            value={shownGameId}
            // The number shown belongs to the previous game, so it is cleared unless it was typed
            onChange={(e) => setDraft({ ...draft, gameId: e.target.value, sens: draft.sens ?? '' })}
          >
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{pt ? 'Sensibilidade no jogo' : 'In-game sensitivity'}</span>
          <input
            type="number"
            step="any"
            min="0"
            max="1000"
            value={shownSens}
            onChange={(e) => setDraft({ ...draft, sens: e.target.value })}
          />
        </label>
        <label className="field">
          <span>DPI</span>
          <input
            type="number"
            step={50}
            min={100}
            max={32000}
            value={shownDpi}
            onChange={(e) => setDraft({ ...draft, dpi: e.target.value })}
          />
        </label>
        <button type="submit" className="btn-primary" disabled={cm360 === null}>
          <Crosshair size={16} />
          {pt ? 'Treinar na arena' : 'Train in the arena'}
        </button>
      </form>
      <p className="muted-text">
        {pt
          ? 'Sem conversão. Estes valores ficam guardados para a próxima vez que abrires o ArcSight.'
          : 'No conversion. These values are kept for the next time you open ArcSight.'}
      </p>
    </section>
  );
}
