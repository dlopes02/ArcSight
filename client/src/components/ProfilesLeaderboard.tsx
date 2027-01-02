import { Trash2, Trophy, Download, Flame } from 'lucide-react';
import { scorePer30s } from '../domain/rank';
import { useLanguage } from '../i18n/LanguageContext';
import type { AimSession, GameDefinition, SetupProfile, TrainingMode } from '../types';

interface ProfilesLeaderboardProps {
  games: GameDefinition[];
  profiles: SetupProfile[];
  leaderboard: AimSession[];
  leaderboardMode: TrainingMode;
  loadingProfiles: boolean;
  loadingLeaderboard: boolean;
  onChangeLeaderboardMode: (mode: TrainingMode) => void;
  onLoadProfile: (profile: SetupProfile) => void;
  onDeleteProfile: (id: number) => Promise<void>;
}

export function ProfilesLeaderboard({
  games,
  profiles,
  leaderboard,
  leaderboardMode,
  loadingProfiles,
  loadingLeaderboard,
  onChangeLeaderboardMode,
  onLoadProfile,
  onDeleteProfile
}: ProfilesLeaderboardProps) {
  const { language, t } = useLanguage();
  const gameName = (id: string) => games.find((g) => g.id === id)?.shortName ?? id.toUpperCase();
  const numberLocale = language === 'en' ? 'en-US' : 'pt-PT';

  return (
    <section className="profiles-grid" aria-label={t.profiles.sectionAria}>
      {/* Saved Setups */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2>{t.profiles.savedTitle}</h2>
          </div>
          <span className="count-pill">{profiles.length}</span>
        </div>

        {loadingProfiles ? (
          <p className="muted-text">{t.profiles.loadingProfiles}</p>
        ) : profiles.length === 0 ? (
          <p className="muted-text">{t.profiles.emptyProfiles}</p>
        ) : (
          <div className="profile-list">
            {profiles.map((p) => (
              <article key={p.id} className="profile-item">
                <div className="profile-meta">
                  <strong>{p.name}</strong>
                  <div className="profile-tags">
                    <span>
                      {gameName(p.sourceGameId)} ({p.sourceSens}) → {gameName(p.targetGameId)} (
                      <strong>{p.targetSens}</strong>)
                    </span>
                    <span>
                      {p.targetDpi} DPI · {p.cmPer360} cm/360°
                    </span>
                  </div>
                </div>
                <div className="profile-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => onLoadProfile(p)}
                  >
                    <Download size={14} />
                    {t.profiles.loadBtn}
                  </button>
                  <button
                    type="button"
                    className="btn-danger-ghost btn-sm"
                    onClick={() => void onDeleteProfile(p.id)}
                    aria-label={t.profiles.deleteAria(p.name)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Leaderboard */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2>
              <Trophy size={18} /> {t.profiles.leaderboardTitle}
            </h2>
          </div>
          <div className="chip-row">
            {(
              [
                'gridshot',
                'sixshot',
                'micro',
                'reflex',
                'tracking',
                'strafetrack',
                'switching',
                'peekhold',
                'counterstrafe'
              ] as TrainingMode[]
            ).map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${leaderboardMode === m ? 'chip-active' : ''}`}
                onClick={() => onChangeLeaderboardMode(m)}
              >
                {t.profiles.modeLabels[m]}
              </button>
            ))}
          </div>
        </div>

        {loadingLeaderboard ? (
          <p className="muted-text">{t.profiles.loadingLeaderboard}</p>
        ) : leaderboard.length === 0 ? (
          <p className="muted-text">{t.profiles.emptyLeaderboard}</p>
        ) : (
          <div className="table-wrap">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t.profiles.colPlayer}</th>
                  <th>{t.profiles.colScore}</th>
                  <th>{t.profiles.colAccuracy}</th>
                  <th>{t.profiles.colSetup}</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry, idx) => (
                  <tr key={entry.id}>
                    <td className="rank-col">
                      {idx === 0 ? <Flame size={15} className="rank-gold" /> : idx + 1}
                    </td>
                    <td>
                      <strong>{entry.playerName}</strong>
                    </td>
                    <td className="mono accent">
                      {Math.round(scorePer30s(entry.score, entry.durationSec)).toLocaleString(numberLocale)}
                    </td>
                    <td className="mono">{entry.accuracy.toFixed(1)}%</td>
                    <td className="mono muted">
                      {gameName(entry.gameId)} · {entry.cmPer360}cm · {entry.durationSec}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
