import { useEffect, useRef, useState } from 'react';
import { Zap, Monitor, Share2, Check, RotateCcw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { Translations } from '../i18n/translations';
import { soundEngine } from '../engine/sound';
import { getShareUrl } from '../utils/shareUrl';

type ReflexState = 'idle' | 'waiting' | 'ready' | 'too-soon' | 'result';

function getReflexRank(ms: number, ranks: Translations['viplab']['ranks']) {
  if (ms < 160) return { label: ranks.challenger, color: '#ff9a4a' };
  if (ms <= 180) return { label: ranks.diamond, color: '#92bcea' };
  if (ms <= 200) return { label: ranks.emerald, color: '#84b082' };
  if (ms <= 225) return { label: ranks.platinum, color: '#9fe3e6' };
  if (ms <= 255) return { label: ranks.gold, color: '#e8c46a' };
  if (ms <= 290) return { label: ranks.silver, color: '#c5c9c7' };
  return { label: ranks.bronze, color: '#b5764a' };
}

export function VipLab() {
  const { t } = useLanguage();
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
      // Count from the frame that shows the signal, not from the timer that asked for it
      requestAnimationFrame(() => {
        greenTimestampRef.current = performance.now();
      });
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
    const rank = getReflexRank(avgMs, t.viplab.ranks);
    const msg = t.viplab.discordText({
      rankLabel: rank.label,
      bestMs,
      count: historyMs.length,
      avgMs,
      monitorHz: monitorHz ?? 60,
      url: getShareUrl()
    });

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
  const lastMoveRef = useRef(0);

  const handleSensorPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nativeEvt = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];
    const count = Math.max(1, coalesced.length);

    // Time of the last movement in this batch, not of when the page handled it
    const now = nativeEvt.timeStamp;
    const idle = now - lastMoveRef.current > 60;
    lastMoveRef.current = now;
    if (windowStartRef.current === 0 || idle) {
      // These events happened before the window opened, and a still mouse sends nothing
      windowStartRef.current = now;
      eventCountRef.current = 0;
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
    <section className="viplab-stack" aria-label={t.viplab.sectionAria}>
      {/* Monitor Refresh Rate Banner */}
      <div className="card monitor-banner">
        <div className="monitor-info">
          <div className="monitor-icon">
            <Monitor size={22} />
          </div>
          <div>
            <h3>
              {t.viplab.monitorTitle}{' '}
              <span className="accent mono">{monitorHz ? `${monitorHz} Hz` : t.viplab.measuring}</span>
            </h3>
            <p className="muted-text">
              {monitorHz && monitorHz < 75 ? t.viplab.monitorTipLow : t.viplab.monitorTipOk}
            </p>
          </div>
        </div>
      </div>

      <div className="converter-grid">
        {/* Reaction Time Box */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2>{t.viplab.reflexTitle}</h2>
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
                <RotateCcw size={14} /> {t.viplab.clearBtn}
              </button>
            )}
          </div>

          <button
            type="button"
            className={`reflex-pad reflex-${reflexState}`}
            // On touch screens the mouse events only arrive after the finger is lifted
            onPointerDown={(e) => {
              if (e.button === 0) handleReflexClick();
            }}
            onKeyDown={(e) => {
              if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
              e.preventDefault();
              handleReflexClick();
            }}
          >
            {reflexState === 'idle' && (
              <>
                <Zap size={32} />
                <strong>{t.viplab.reflexIdleTitle}</strong>
                <span>{t.viplab.reflexIdleSub}</span>
              </>
            )}
            {reflexState === 'waiting' && (
              <>
                <strong>{t.viplab.reflexWaitTitle}</strong>
                <span>{t.viplab.reflexWaitSub}</span>
              </>
            )}
            {reflexState === 'ready' && (
              <>
                <strong>{t.viplab.reflexReadyTitle}</strong>
                <span>{t.viplab.reflexReadySub}</span>
              </>
            )}
            {reflexState === 'too-soon' && (
              <>
                <strong>{t.viplab.reflexTooSoonTitle}</strong>
                <span>{t.viplab.reflexTooSoonSub}</span>
              </>
            )}
            {reflexState === 'result' && lastMs !== null && (
              <>
                <strong className="reflex-ms">{lastMs} ms</strong>
                <span style={{ color: getReflexRank(lastMs, t.viplab.ranks).color, fontWeight: 700 }}>
                  {getReflexRank(lastMs, t.viplab.ranks).label}
                </span>
                <small>{t.viplab.reflexAttemptSub(historyMs.length)}</small>
              </>
            )}
          </button>

          <div className="metrics-grid">
            <div className="metric-box">
              <span className="metric-label">{t.viplab.bestPb}</span>
              <strong className="metric-val">{bestMs ? `${bestMs} ms` : '—'}</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">{t.viplab.average}</span>
              <strong className="metric-val">{avgMs ? `${avgMs} ms` : '—'}</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">{t.viplab.attempts}</span>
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
              {copiedReflex ? t.viplab.discordCopied : t.viplab.discordChallenge}
            </button>
          )}
        </div>

        {/* Mouse Polling Rate Hz Tester */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2>{t.viplab.pollingTitle}</h2>
            </div>
            <button type="button" className="btn-ghost btn-sm" onClick={resetPolling}>
              <RotateCcw size={14} /> {t.viplab.resetBtn}
            </button>
          </div>

          <div
            className="polling-zone"
            onPointerMove={handleSensorPointerMove}
            role="region"
            aria-label={t.viplab.pollingRegionAria}
          >
            <div className="polling-readout">
              <strong>{currentHz} Hz</strong>
              <span>{t.viplab.pollingHint}</span>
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
              <span className="metric-label">{t.viplab.peakDetected}</span>
              <strong className="metric-val accent">{peakHz} Hz</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">{t.viplab.usbLatency}</span>
              <strong className="metric-val">
                {peakHz > 0 ? `${(1000 / peakHz).toFixed(2)} ms` : '—'}
              </strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">{t.viplab.esportsStatus}</span>
              <strong className="metric-val">
                {peakHz >= 850
                  ? t.viplab.statusPro
                  : peakHz >= 420
                    ? t.viplab.statusGood
                    : peakHz > 0
                      ? t.viplab.statusLow
                      : t.viplab.statusWaiting}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
