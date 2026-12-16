import { describe, it, expect } from 'vitest';
import { convertSensitivity, classifySensitivity } from '../src/domain/sensitivity.js';

describe('Sensitivity conversion domain logic', () => {
  it('converts Valorant sensitivity to CS2 accurately (3.1818x ratio at same DPI)', () => {
    const result = convertSensitivity({
      sourceGameId: 'valorant',
      targetGameId: 'cs2',
      sourceSensitivity: 0.35,
      sourceDpi: 800,
      targetDpi: 800
    });

    // 0.35 * (0.07 / 0.022) = 1.113636...
    expect(result.targetSensitivity).toBeCloseTo(1.1136, 3);
    expect(result.sourceEdpi).toBe(280);
    expect(result.targetEdpi).toBeCloseTo(890.9, 1);
    expect(result.cmPer360).toBeCloseTo(46.65, 1);
    expect(result.profileTier).toBe('low');
  });

  it('preserves cm/360 when converting between different DPIs in the same game', () => {
    const result = convertSensitivity({
      sourceGameId: 'valorant',
      targetGameId: 'valorant',
      sourceSensitivity: 0.4,
      sourceDpi: 800,
      targetDpi: 1600
    });

    expect(result.targetSensitivity).toBeCloseTo(0.2, 4);
    expect(result.sourceEdpi).toBe(320);
    expect(result.targetEdpi).toBe(320);
  });

  it('classifies sensitivity tiers correctly', () => {
    expect(classifySensitivity(52)).toBe('low');
    expect(classifySensitivity(32)).toBe('medium');
    expect(classifySensitivity(18)).toBe('high');
    expect(classifySensitivity(10)).toBe('ultra-high');
  });

  it('throws on invalid game or out-of-range DPI', () => {
    expect(() =>
      convertSensitivity({
        sourceGameId: 'unknown',
        targetGameId: 'cs2',
        sourceSensitivity: 1,
        sourceDpi: 800,
        targetDpi: 800
      })
    ).toThrow();

    expect(() =>
      convertSensitivity({
        sourceGameId: 'valorant',
        targetGameId: 'cs2',
        sourceSensitivity: 0.5,
        sourceDpi: 50,
        targetDpi: 800
      })
    ).toThrow();
  });
});
