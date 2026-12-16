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
    const timer = window.setTimeout(() => setFlashing(false), 90);
    return () => window.clearTimeout(timer);
  }, [hitFlashId]);

  const { color, size, thickness, gap, dot } = config;

  return (
    <div className="crosshair-overlay" aria-hidden="true">
      {/* Top */}
      <span
        className="crosshair-arm"
        style={{
          width: `${thickness}px`,
          height: `${size}px`,
          backgroundColor: color,
          transform: `translate(-50%, calc(-100% - ${gap}px))`
        }}
      />
      {/* Bottom */}
      <span
        className="crosshair-arm"
        style={{
          width: `${thickness}px`,
          height: `${size}px`,
          backgroundColor: color,
          transform: `translate(-50%, ${gap}px)`
        }}
      />
      {/* Left */}
      <span
        className="crosshair-arm"
        style={{
          width: `${size}px`,
          height: `${thickness}px`,
          backgroundColor: color,
          transform: `translate(calc(-100% - ${gap}px), -50%)`
        }}
      />
      {/* Right */}
      <span
        className="crosshair-arm"
        style={{
          width: `${size}px`,
          height: `${thickness}px`,
          backgroundColor: color,
          transform: `translate(${gap}px, -50%)`
        }}
      />
      {dot && (
        <span
          className="crosshair-dot"
          style={{
            width: `${Math.max(thickness, 2)}px`,
            height: `${Math.max(thickness, 2)}px`,
            backgroundColor: color
          }}
        />
      )}
      {flashing && <span className="hitmarker-ring" />}
    </div>
  );
}
