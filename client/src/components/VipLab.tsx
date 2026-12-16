import { useEffect, useRef, useState } from 'react';
import { Zap, Activity, Monitor, Share2, Check, RotateCcw } from 'lucide-react';
import { soundEngine } from '../engine/sound';

type ReflexState = 'idle' | 'waiting' | 'ready' | 'too-soon' | 'result';

function getReflexRank(ms: number) {
  if (ms < 165) return { label: 'RADIANT / PRO TIER', color: '#00f5d4' };
  if (ms <= 190) return { label: 'IMMORTAL / ELITE', color: '#38bdf8' };
  if (ms <= 220) return { label: 'DIAMOND / COMPETITIVO', color: '#facc15' };
  return { label: 'PLATINUM / WARMUP', color: '#94a3b8' };
}

export function VipLab() {
  // 1. Monitor Refresh Rate (Hz)
  const [monitorHz, setMonitorHz] = useState<number | null>(null);

  useEffect(() => {
    let rafId = 0;
    let frames = 0;
    let start = performance.now();
    let active = true;

    const measure = (now: number) => {
      if (!active) return;
      frames += 1;
      const elapsed = now - start;
      if (elapsed >= 900) {
        const fps = Math.round((frames * 1000) / elapsed);
        setMonitorHz(fps);
        frames = 0;
        start = now;
      }
      rafId = requestAnimationFrame(measure);
    };
    rafId = requestAnimationFrame(measure);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, []);

  // 2. Pure Reaction Time Tester (ms)
  const [reflexState, setReflexState] = useState<ReflexState>('idle');
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [historyMs, setHistoryMs] = useState<number[]>([]);
  const [copiedReflex, setCopiedReflex] = useState(false);
  const greenTimestampRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleGreenSignal = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setReflexState('waiting');
    const delay = 1400 + Math.random() * 2600;
    timerRef.current = window.setTimeout(() => {
      greenTimestampRef.current = performance.now();
      setReflexState('ready');
    }, delay);
  };

  const handleReflexClick = () => {
    if (reflexState === 'idle' || reflexState === 'result' || reflexState === 'too-soon') {
      scheduleGreenSignal();
      return;
    }

    if (reflexState === 'waiting') {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      soundEngine.playMiss();
      setReflexState('too-soon');
      return;
    }

    if (reflexState === 'ready') {
      const reaction = Math.max(1, Math.round(performance.now() - greenTimestampRef.current));
      soundEngine.playHit();
      setLastMs(reaction);
      setHistoryMs((prev) => [...prev.slice(-4), reaction]);
      setReflexState('result');
    }
  };

  const bestMs = historyMs.length > 0 ? Math.min(...historyMs) : null;
  const avgMs =
    historyMs.length > 0
      ? Math.round(historyMs.reduce((sum, v) => sum + v, 0) / historyMs.length)
      : null;

  const handleShareReflexDiscord = async () => {
    if (!bestMs || !avgMs) return;
    const rank = getReflexRank(avgMs);
    const url =
      typeof window !== 'undefined' && window.location.href.startsWith('http')
        ? window.location.href
        : 'https://dlopes02.github.io/arcsight/';
    const msg = [
      `⚡ **ARCSIGHT VIP — TESTE DE REFLEXO**`,
      `🏆 Tier: **${rank.label}**`,
      `⏱️ Melhor Reflexo: **${bestMs} ms** | Média (${historyMs.length}x): **${avgMs} ms**`,
      `🖥️ Monitor detetado: **${monitorHz ?? 60} Hz**`,
      `🔗 Consegues reagir mais rápido? ${url}`
    ].join('\n');

    try {
      await navigator.clipboard.writeText(msg);
      setCopiedReflex(true);
      window.setTimeout(() => setCopiedReflex(false), 2400);
    } catch {
      // ignore
    }
  };

  // 3. Mouse USB Polling Rate Scanner (Hz)
  const [currentHz, setCurrentHz] = useState(0);
  const [peakHz, setPeakHz] = useState(0);
  const [bars, setBars] = useState<number[]>(() => Array(20).fill(0));
  const eventCountRef = useRef(0);
  const windowStartRef = useRef(0);

  const handleSensorPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nativeEvt = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];
    const count = Math.max(1, coalesced.length);

    const now = performance.now();
    if (windowStartRef.current === 0) {
      windowStartRef.current = now;
      eventCountRef.current = count;
      return;
    }

    eventCountRef.current += count;
    const elapsed = now - windowStartRef.current;

    if (elapsed >= 200) {
      const hz = Math.round((eventCountRef.current * 1000) / elapsed);
      setCurrentHz(hz);
      setPeakHz((prev) => Math.max(prev, hz));
      setBars((prev) => [...prev.slice(1), hz]);
      windowStartRef.current = now;
      eventCountRef.current = 0;
    }
  };

  const resetPolling = () => {
    setCurrentHz(0);
    setPeakHz(0);
    setBars(Array(20).fill(0));
    windowStartRef.current = 0;
    eventCountRef.current = 0;
  };

  return (
    <section className="viplab-stack" aria-label="Laboratório VIP de Hardware e Reflexo">
      {/* Monitor Refresh Rate Banner */}
      <div className="card monitor-banner">
        <div className="monitor-info">
          <div className="monitor-icon">
            <Monitor size={22} />
          </div>
          <div>
            <span className="eyebrow vip-eyebrow">DIAGNÓSTICO DE ECRÃ EM TEMPO REAL</span>
            <h3>
              Taxa Atual do Monitor:{' '}
              <span className="accent mono">{monitorHz ? `${monitorHz} Hz` : 'A medir...'}</span>
            </h3>
            <p className="muted-text">
              {monitorHz && monitorHz < 75
                ? 'Dica Pro: O teu navegador está a correr a ~60Hz. Se tens monitor 144Hz/240Hz, verifica as Definições Avançadas de Ecrã do Windows!'
                : 'Excelente! Taxa de atualização fluida ativa para baixa latência na Arena 3D.'}
            </p>
          </div>
        </div>
        <span className="vip-tag">HARDWARE LAB</span>
      </div>

      <div className="converter-grid">
        {/* Reaction Time Box */}
        <div className="card">
          <div className="card-header">
            <div>
              <span className="eyebrow vip-eyebrow">
                <Zap size={13} /> TEMPO DE REAÇÃO COGNITIVA (MS)
              </span>
              <h2>Teste de Reflexo Puro</h2>
            </div>
            {historyMs.length > 0 && (
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => {
                  setHistoryMs([]);
                  setLastMs(null);
                  setReflexState('idle');
                }}
              >
                <RotateCcw size={14} /> Limpar
              </button>
            )}
          </div>

          <button
            type="button"
            className={`reflex-pad reflex-${reflexState}`}
            onMouseDown={handleReflexClick}
          >
            {reflexState === 'idle' && (
              <>
                <Zap size={32} />
                <strong>Clica para Iniciar Teste de Reflexo</strong>
                <span>Assim que a caixa ficar VERDE, clica o mais rápido possível!</span>
              </>
            )}
            {reflexState === 'waiting' && (
              <>
                <strong>AGUARDA O VERDE...</strong>
                <span>Não cliques ainda!</span>
              </>
            )}
            {reflexState === 'ready' && (
              <>
                <strong>CLICA AGORA!</strong>
                <span>DISPARA!</span>
              </>
            )}
            {reflexState === 'too-soon' && (
              <>
                <strong>Disparaste cedo demais!</strong>
                <span>Clica para tentar novamente.</span>
              </>
            )}
            {reflexState === 'result' && lastMs !== null && (
              <>
                <strong className="reflex-ms">{lastMs} ms</strong>
                <span style={{ color: getReflexRank(lastMs).color, fontWeight: 700 }}>
                  {getReflexRank(lastMs).label}
                </span>
                <small>Clica para fazer mais uma tentativa ({historyMs.length}/5)</small>
              </>
            )}
          </button>

          <div className="metrics-grid">
            <div className="metric-box">
              <span className="metric-label">Melhor (PB)</span>
              <strong className="metric-val">{bestMs ? `${bestMs} ms` : '—'}</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Média</span>
              <strong className="metric-val">{avgMs ? `${avgMs} ms` : '—'}</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Tentativas</span>
              <strong className="metric-val">{historyMs.length}</strong>
            </div>
          </div>

          {bestMs && (
            <button
              type="button"
              className="btn-discord"
              onClick={() => void handleShareReflexDiscord()}
            >
              {copiedReflex ? <Check size={16} /> : <Share2 size={16} />}
              {copiedReflex
                ? 'Copiado! Faz Ctrl+V no Discord!'
                : 'Desafiar Malta no Discord com este Reflexo'}
            </button>
          )}
        </div>

        {/* Mouse Polling Rate Hz Tester */}
        <div className="card">
          <div className="card-header">
            <div>
              <span className="eyebrow vip-eyebrow">
                <Activity size={13} /> SENSOR USB · POLLING RATE
              </span>
              <h2>Scanner de Hz do Rato</h2>
            </div>
            <button type="button" className="btn-ghost btn-sm" onClick={resetPolling}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div
            className="polling-zone"
            onPointerMove={handleSensorPointerMove}
            role="region"
            aria-label="Zona de leitura de Polling Rate do rato"
          >
            <div className="polling-readout">
              <strong>{currentHz} Hz</strong>
              <span>Mexe o rato em círculos contínuos aqui dentro!</span>
            </div>

            <div className="polling-bars" aria-hidden="true">
              {bars.map((val, i) => {
                const heightPct = Math.min(100, Math.max(6, (val / 1100) * 100));
                return (
                  <span
                    key={i}
                    className="polling-bar"
                    style={{ height: `${heightPct}%` }}
                  />
                );
              })}
            </div>
          </div>

          <div className="metrics-grid">
            <div className="metric-box">
              <span className="metric-label">Pico Detetado</span>
              <strong className="metric-val accent">{peakHz} Hz</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Latência USB</span>
              <strong className="metric-val">
                {peakHz > 0 ? `${(1000 / peakHz).toFixed(2)} ms` : '—'}
              </strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Status Esports</span>
              <strong className="metric-val">
                {peakHz >= 850
                  ? '1000Hz+ Pro'
                  : peakHz >= 420
                    ? '500Hz Bom'
                    : peakHz > 0
                      ? '125Hz Baixo'
                      : 'Aguardando'}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
