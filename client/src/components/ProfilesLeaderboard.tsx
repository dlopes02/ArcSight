import { Trash2, Trophy, Download, Flame } from 'lucide-react';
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
  const gameName = (id: string) => games.find((g) => g.id === id)?.shortName ?? id.toUpperCase();

  return (
    <section className="profiles-grid" aria-label="Perfis Salvos e Ranking">
      {/* Saved Setups */}
      <div className="card">
        <div className="card-header">
          <div>
            <span className="eyebrow">PRESETS DE SETUP</span>
            <h2>Perfis Salvos</h2>
          </div>
          <span className="count-pill">{profiles.length}</span>
        </div>

        {loadingProfiles ? (
          <p className="muted-text">Carregando perfis...</p>
        ) : profiles.length === 0 ? (
          <p className="muted-text">
            Nenhum perfil salvo ainda. Salve uma conversão no Conversor para carregá-la com 1 clique.
          </p>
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
                    Carregar
                  </button>
                  <button
                    type="button"
                    className="btn-danger-ghost btn-sm"
                    onClick={() => void onDeleteProfile(p.id)}
                    aria-label={`Excluir perfil ${p.name}`}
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
            <span className="eyebrow">ARENA 3D TOP 10</span>
            <h2>
              <Trophy size={18} /> Ranking Competitivo
            </h2>
          </div>
          <div className="chip-row">
            {(['gridshot', 'tracking', 'micro', 'reflex'] as TrainingMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`chip ${leaderboardMode === m ? 'chip-active' : ''}`}
                onClick={() => onChangeLeaderboardMode(m)}
              >
                {m === 'gridshot'
                  ? 'Gridshot'
                  : m === 'tracking'
                    ? 'Tracking'
                    : m === 'micro'
                      ? 'Micro'
                      : 'Reflex VIP'}
              </button>
            ))}
          </div>
        </div>

        {loadingLeaderboard ? (
          <p className="muted-text">Carregando ranking...</p>
        ) : leaderboard.length === 0 ? (
          <p className="muted-text">Nenhuma sessão registrada neste modo ainda.</p>
        ) : (
          <div className="table-wrap">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Jogador</th>
                  <th>Score</th>
                  <th>Precisão</th>
                  <th>Setup</th>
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
                    <td className="mono accent">{entry.score.toLocaleString('pt-BR')}</td>
                    <td className="mono">{entry.accuracy.toFixed(1)}%</td>
                    <td className="mono muted">
                      {gameName(entry.gameId)} · {entry.cmPer360}cm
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
