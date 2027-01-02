import { useMemo, useState } from 'react';
import { Activity, Crosshair, Flame, ShieldCheck, TrendingUp, Zap } from 'lucide-react';
import type { AimSession, TrainingMode } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface AnalyticsDashboardProps {
  sessions: AimSession[];
  currentCm360: number;
  currentGameShort: string;
  onApplyAutoSens: (cmDeltaPct: number) => void;
  onStartAutoSensTest: () => void;
}

interface BenchmarkRank {
  name: string;
  color: string;
  minScore: number;
}

const RANKS: BenchmarkRank[] = [
  { name: 'BRONZE', color: '#b5764a', minScore: 0 },
  { name: 'SILVER', color: '#c5c9c7', minScore: 22000 },
  { name: 'GOLD', color: '#e8c46a', minScore: 32000 },
  { name: 'PLATINUM', color: '#9fe3e6', minScore: 42000 },
  { name: 'EMERALD', color: '#84b082', minScore: 52000 },
  { name: 'DIAMOND', color: '#92bcea', minScore: 60000 },
  { name: 'CHALLENGER', color: '#ff9a4a', minScore: 70000 }
];

export function computeBenchmarkInfo(sessions: AimSession[], pt = false) {
  if (sessions.length === 0) {
    return {
      isUnranked: true,
      rank: { name: pt ? 'SEM RANK' : 'UNRANKED', color: '#ccd4ee', minScore: 0 },
      nextRank: RANKS[0],
      avgScore: 0,
      progressPct: 0
    };
  }
  const topScores = [...sessions]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.score);
  const avgScore = Math.round(topScores.reduce((a, b) => a + b, 0) / topScores.length);

  let rankIdx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (avgScore >= RANKS[i].minScore) rankIdx = i;
  }
  const rank = RANKS[rankIdx];
  const nextRank = RANKS[Math.min(RANKS.length - 1, rankIdx + 1)];
  const progressPct =
    rankIdx === RANKS.length - 1
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(((avgScore - rank.minScore) / Math.max(1, nextRank.minScore - rank.minScore)) * 100)
          )
        );
  return { isUnranked: false, rank, nextRank, avgScore, progressPct };
}

export function AnalyticsDashboard({
  sessions,
  currentCm360,
  currentGameShort,
  onApplyAutoSens,
  onStartAutoSensTest
}: AnalyticsDashboardProps) {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const [filterMode, setFilterMode] = useState<'all' | TrainingMode>('all');
  const [appliedDelta, setAppliedDelta] = useState<number | null>(null);

  const benchmark = useMemo(() => computeBenchmarkInfo(sessions, pt), [sessions, pt]);

  const radarAxes = useMemo(() => {
    const byModes = (modes: TrainingMode[], fallback = 48) => {
      const list = sessions.filter((s) => modes.includes(s.mode));
      if (list.length === 0) return fallback;
      const best = Math.max(...list.map((s) => s.score));
      return Math.min(100, Math.max(20, Math.round((best / 72000) * 100)));
    };
    const avgAcc =
      sessions.length > 0
        ? Math.round(sessions.reduce((sum, s) => sum + s.accuracy, 0) / sessions.length)
        : 65;
    const avgReact =
      sessions.filter((s) => s.avgReactionMs > 0).length > 0
        ? Math.round(
            sessions.filter((s) => s.avgReactionMs > 0).reduce((sum, s) => sum + s.avgReactionMs, 0) /
              sessions.filter((s) => s.avgReactionMs > 0).length
          )
        : 290;
    const speed = Math.min(100, Math.max(20, Math.round(((450 - avgReact) / 260) * 100)));

    return [
      { label: pt ? 'Flicks' : 'Flicking', val: byModes(['gridshot', 'reflex']) },
      { label: pt ? 'Tracking' : 'Tracking', val: byModes(['tracking', 'strafetrack', 'switching']) },
      { label: pt ? 'Precisão' : 'Precision', val: Math.min(100, avgAcc) },
      { label: pt ? 'Velocidade' : 'Speed', val: speed },
      { label: 'Micro', val: byModes(['micro', 'sixshot', 'peekhold']) },
      {
        label: pt ? 'Consistência' : 'Consistency',
        val: Math.min(100, 35 + sessions.length * 4)
      }
    ];
  }, [sessions, pt]);

  const chartSessions = useMemo(() => {
    const filtered =
      filterMode === 'all' ? sessions : sessions.filter((s) => s.mode === filterMode);
    return [...filtered].slice(0, 14).reverse();
  }, [sessions, filterMode]);

  const latestWithTelemetry = useMemo(
    () => sessions.find((s) => s.telemetry && (s.telemetry.overshoots > 0 || s.telemetry.undershoots > 0 || s.telemetry.avgTimeToTargetMs > 0)),
    [sessions]
  );

  // SVG Radar geometry
  const cx = 120;
  const cy = 115;
  const maxR = 78;
  const radarPoints = radarAxes
    .map((axis, i) => {
      const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
      const r = (axis.val / 100) * maxR;
      return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
    })
    .join(' ');

  // SVG Line Chart geometry
  const maxChartScore = Math.max(10000, ...chartSessions.map((s) => s.score));
  const chartPoints = chartSessions
    .map((s, i) => {
      const x = chartSessions.length <= 1 ? 160 : 18 + (i / (chartSessions.length - 1)) * 284;
      const y = 118 - (s.score / maxChartScore) * 96;
      return `${x},${y}`;
    })
    .join(' ');

  const tel = latestWithTelemetry?.telemetry;
  const hasTargetTimes = (latestWithTelemetry?.avgReactionMs ?? 0) > 0;
  const totalErr = (tel?.overshoots ?? 0) + (tel?.undershoots ?? 0);
  const overPct = totalErr > 0 ? Math.round(((tel?.overshoots ?? 0) / totalErr) * 100) : 50;

  return (
    <section className="analytics-stack">
      {/* Top Benchmark Banner */}
      <div className="card benchmark-banner">
        <div className="benchmark-left">
          <span className="eyebrow">
            <ShieldCheck size={14} /> {pt ? 'Rank atual' : 'Current Rank'}
          </span>
          <div className="benchmark-rank-row">
            <span className="benchmark-rank-pill" style={{ borderColor: benchmark.rank.color, color: benchmark.rank.color }}>
              {benchmark.rank.name}
            </span>
            <div>
              <strong>{benchmark.isUnranked ? '—' : `${benchmark.avgScore.toLocaleString(pt ? 'pt-PT' : 'en-US')} PTS`}</strong>
              <span className="muted-inline">
                {benchmark.isUnranked
                  ? pt
                    ? 'Completa a 1ª sessão para obter rank'
                    : 'Complete your 1st session to get ranked'
                  : `${pt ? 'Média das 8 melhores. A seguir:' : 'Average of your best 8. Next:'} ${benchmark.nextRank.name} (${benchmark.progressPct}%)`}
              </span>
            </div>
          </div>
          <div className="benchmark-bar-track">
            <div
              className="benchmark-bar-fill"
              style={{ width: `${benchmark.progressPct}%`, background: benchmark.rank.color }}
            />
          </div>
        </div>
        <div className="benchmark-actions">
          <div className="mini-stat-box">
            <span>{pt ? 'Sessões' : 'Sessions'}</span>
            <strong>{sessions.length}</strong>
          </div>
          <div className="mini-stat-box">
            <span>{currentGameShort}</span>
            <strong>{currentCm360.toFixed(1)} cm/360</strong>
          </div>
          <button type="button" className="btn-primary" onClick={onStartAutoSensTest}>
            <Zap size={15} /> {pt ? 'Calibrar sens (60 s)' : 'Auto-Sens (60s)'}
          </button>
        </div>
      </div>

      <div className="converter-grid">
        {/* 6-Axis Radar */}
        <div className="card">
          <div className="card-header">
            <div className="card-title-group">
              <Crosshair size={18} className="accent-cyan" />
              <h2>{pt ? 'Radar de mira' : 'Aim Radar'}</h2>
            </div>
          </div>
          <div className="radar-wrap">
            <svg viewBox="0 0 240 230" className="radar-svg" role="img" aria-label={pt ? 'Radar de mira' : 'Aim radar'}>
              {[0.33, 0.66, 1].map((scale) => (
                <polygon
                  key={scale}
                  points={radarAxes
                    .map((_, i) => {
                      const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                      return `${cx + Math.cos(angle) * maxR * scale},${cy + Math.sin(angle) * maxR * scale}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="rgba(204,212,238,0.18)"
                  strokeWidth="1"
                />
              ))}
              {radarAxes.map((axis, i) => {
                const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                const x2 = cx + Math.cos(angle) * maxR;
                const y2 = cy + Math.sin(angle) * maxR;
                const lx = cx + Math.cos(angle) * (maxR + 18);
                const ly = cy + Math.sin(angle) * (maxR + 14);
                return (
                  <g key={axis.label}>
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="rgba(204,212,238,0.15)" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#c5c9c7"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      {axis.label}
                    </text>
                  </g>
                );
              })}
              <polygon
                points={radarPoints}
                fill="rgba(255, 176, 112, 0.22)"
                stroke="#ff9a4a"
                strokeWidth="2"
              />
            </svg>
            <div className="radar-scores-list">
              {radarAxes.map((a) => (
                <div key={a.label} className="radar-score-row">
                  <span>{a.label}</span>
                  <strong>{a.val}/100</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Evolution Line Chart */}
        <div className="card">
          <div className="card-header">
            <div className="card-title-group">
              <TrendingUp size={18} className="accent-cyan" />
              <h2>{pt ? 'Evolução da pontuação' : 'Score Progression'}</h2>
            </div>
            <select
              className="compact-select"
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'all' | TrainingMode)}
              aria-label={pt ? 'Filtrar por modo' : 'Filter by mode'}
            >
              <option value="all">{pt ? 'Todos os modos' : 'All modes'}</option>
              <option value="gridshot">Gridshot</option>
              <option value="sixshot">Sixshot</option>
              <option value="micro">Micro</option>
              <option value="reflex">Reflex</option>
              <option value="tracking">Tracking</option>
              <option value="strafetrack">Strafe Track</option>
              <option value="switching">Switching</option>
              <option value="peekhold">Peek Hold</option>
              <option value="counterstrafe">Counter-Strafe</option>
            </select>
          </div>
          {chartSessions.length === 0 ? (
            <div className="empty-state">{pt ? 'Joga uma sessão neste modo para ver o gráfico.' : 'Play a session in this mode to see progression.'}</div>
          ) : (
            <div className="chart-wrap">
              <svg viewBox="0 0 320 135" className="line-chart-svg">
                <line x1="18" y1="22" x2="302" y2="22" stroke="rgba(204,212,238,0.12)" />
                <line x1="18" y1="70" x2="302" y2="70" stroke="rgba(204,212,238,0.12)" />
                <line x1="18" y1="118" x2="302" y2="118" stroke="rgba(204,212,238,0.2)" />
                {chartSessions.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#ff9a4a"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    points={chartPoints}
                  />
                )}
                {chartSessions.map((s, i) => {
                  const x = chartSessions.length <= 1 ? 160 : 18 + (i / (chartSessions.length - 1)) * 284;
                  const y = 118 - (s.score / maxChartScore) * 96;
                  return (
                    <circle key={s.id} cx={x} cy={y} r="3.8" fill="#ffe08a" stroke="#0a1230" strokeWidth="1.5">
                      <title>{`${s.mode.toUpperCase()}: ${s.score} pts (${s.accuracy}%)`}</title>
                    </circle>
                  );
                })}
              </svg>
              <div className="chart-caption">
                <span>{pt ? 'Mais antigo' : 'Oldest'}</span>
                <span>{pt ? 'Topo do gráfico' : 'Chart top'}: {maxChartScore.toLocaleString(pt ? 'pt-PT' : 'en-US')} pts</span>
                <span>{pt ? 'Mais recente' : 'Latest'}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Telemetry & Auto-Sens Card */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <Activity size={18} className="accent-coral" />
            <h2>{pt ? 'Análise de erros' : 'Error Analysis'}</h2>
          </div>
          {tel && (
            <span className="pill-soft">
              {latestWithTelemetry?.mode.toUpperCase()} · {tel.sensAdvice === 'lower' ? (pt ? 'Sens alta' : 'Sens Too High') : tel.sensAdvice === 'raise' ? (pt ? 'Sens baixa' : 'Sens Too Low') : (pt ? 'Sens equilibrada' : 'Balanced Sens')}
            </span>
          )}
        </div>

        {!tel ? (
          <p className="muted-inline">
            {pt
              ? 'Faz um treino na arena para veres aqui os teus erros.'
              : 'Play a round in the arena to see your misses here.'}
          </p>
        ) : (
          <div className="telemetry-grid">
            <div className="telemetry-block">
              <span className="telemetry-label">{pt ? 'Passar do alvo ou ficar curto' : 'Overshoot vs Undershoot'}</span>
              <div className="over-under-bar">
                <div className="over-fill" style={{ width: `${overPct}%` }} />
              </div>
              <div className="over-under-labels">
                <span>{pt ? 'Passou' : 'Overshoot'}: <strong>{tel.overshoots}</strong></span>
                <span>{pt ? 'Ficou curto' : 'Undershoot'}: <strong>{tel.undershoots}</strong></span>
              </div>
              <div className="metrics-grid compact-metrics">
                <div className="metric-box">
                  <span>{pt ? 'Tempo até ao alvo' : 'Time to Target'}</span>
                  <strong>{hasTargetTimes ? `${tel.avgTimeToTargetMs} ms` : '—'}</strong>
                </div>
                <div className="metric-box">
                  <span>{pt ? 'Correção final' : 'Micro-Correction'}</span>
                  <strong>{hasTargetTimes ? `${tel.avgMicroCorrectionMs} ms` : '—'}</strong>
                </div>
              </div>
            </div>

            <div className="telemetry-block">
              <span className="telemetry-label">{pt ? 'Onde falhas' : 'Where You Miss'}</span>
              <div className="quadrant-grid">
                <div className="quad-cell"><span>{pt ? 'Cima, esq.' : 'Top left'}</span><strong>{tel.quadrantMisses.tl}</strong></div>
                <div className="quad-cell"><span>{pt ? 'Cima, dir.' : 'Top right'}</span><strong>{tel.quadrantMisses.tr}</strong></div>
                <div className="quad-cell"><span>{pt ? 'Baixo, esq.' : 'Bottom left'}</span><strong>{tel.quadrantMisses.bl}</strong></div>
                <div className="quad-cell"><span>{pt ? 'Baixo, dir.' : 'Bottom right'}</span><strong>{tel.quadrantMisses.br}</strong></div>
              </div>
            </div>

            <div className="telemetry-block telemetry-coach">
              <span className="telemetry-label">
                <Flame size={14} /> {pt ? 'Recomendação' : 'Recommendation'}
              </span>
              <p className="coach-text">
                {tel.sensAdvice === 'lower'
                  ? pt
                    ? `Estás a passar do alvo (${tel.overshoots} vezes). Aumentar o cm/360 em 8% ajuda a estabilizar.`
                    : `You are overshooting targets (${tel.overshoots} overshoots). Increasing cm/360 by 8% will stabilize micro-adjustments.`
                  : tel.sensAdvice === 'raise'
                    ? pt
                      ? `Estás a ficar curto nos flicks (${tel.undershoots} vezes). Baixar o cm/360 em 8% torna o flick mais rápido.`
                      : `You are undershooting flicks (${tel.undershoots} undershoots). Decreasing cm/360 by 8% speeds up initial flicks.`
                    : pt
                      ? 'Bom equilíbrio entre velocidade e correção. Mantém a sensibilidade atual.'
                      : 'Great balance between flick speed and micro-correction. Keep your current sensitivity!'}
              </p>
              {tel.suggestedCmDeltaPct !== 0 && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    onApplyAutoSens(tel.suggestedCmDeltaPct);
                    setAppliedDelta(tel.suggestedCmDeltaPct);
                  }}
                >
                  {appliedDelta !== null
                    ? pt ? 'Sensibilidade ajustada' : 'Sensitivity Adjusted!'
                    : pt
                      ? `Aplicar ajuste (${tel.suggestedCmDeltaPct > 0 ? '+8% cm/360' : '-8% cm/360'})`
                      : `Apply Adjustment (${tel.suggestedCmDeltaPct > 0 ? '+8% cm/360' : '-8% cm/360'})`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
