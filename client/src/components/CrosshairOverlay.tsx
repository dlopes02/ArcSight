import { useEffect, useState } from 'react';
import type { CrosshairConfig } from '../types';

interface CrosshairOverlayProps {
  config: CrosshairConfig;
  hitFlashId: number;
}

export function CrosshairOverlay({ config, hitFlashId }: CrosshairOverlayProps) {
  const [flashing, setFlashing] = useState(false);

  useEffect(() => {
    if (hitFlashId === 0) return;
    setFlashing(true);
    const timer = window.setTimeout(() => setFlashing(false), 95);
    return () => window.clearTimeout(timer);
  }, [hitFlashId]);

  const { color, size, thickness, gap, dot, outline = true, tStyle = false } = config;
  const armShadow = outline ? '0 0 0 1px rgba(0, 0, 0, 0.88)' : 'none';

  return (
    <div className="crosshair-overlay" aria-hidden="true">
      {/* Top (hidden in T-Style) */}
      {size > 0 && !tStyle && (
        <span
          className="crosshair-arm"
          style={{
            width: `${thickness}px`,
            height: `${size}px`,
            backgroundColor: color,
            boxShadow: armShadow,
            transform: `translate(-50%, calc(-100% - ${gap}px))`
          }}
        />
      )}
      {/* Bottom */}
      {size > 0 && (
        <span
          className="crosshair-arm"
          style={{
            width: `${thickness}px`,
            height: `${size}px`,
            backgroundColor: color,
            boxShadow: armShadow,
            transform: `translate(-50%, ${gap}px)`
          }}
        />
      )}
      {/* Left */}
      {size > 0 && (
        <span
          className="crosshair-arm"
          style={{
            width: `${size}px`,
            height: `${thickness}px`,
            backgroundColor: color,
            boxShadow: armShadow,
            transform: `translate(calc(-100% - ${gap}px), -50%)`
          }}
        />
      )}
      {/* Right */}
      {size > 0 && (
        <span
          className="crosshair-arm"
          style={{
            width: `${size}px`,
            height: `${thickness}px`,
            backgroundColor: color,
            boxShadow: armShadow,
            transform: `translate(${gap}px, -50%)`
          }}
        />
      )}
      {dot && (
        <span
          className="crosshair-dot"
          style={{
            width: `${Math.max(thickness, 2)}px`,
            height: `${Math.max(thickness, 2)}px`,
            backgroundColor: color,
            boxShadow: armShadow
          }}
        />
      )}
      {flashing && <span className="hitmarker-ring" />}
    </div>
  );
}
