import { beforeEach, describe, expect, it } from 'vitest';
import { catacombCountdown, catacombReadyAt, catacombSecondsLeft, markCatacombFight } from '@/lib/catacomb-cooldown';
import { catacombFightCooldownSeconds } from '@/lib/inn-rules';

describe('Catacomb fight pacing', () => {
  beforeEach(() => localStorage.clear());
  it('allows one fight every thirty minutes', () => {
    expect(catacombFightCooldownSeconds).toBe(1800);
    const foughtAt = Date.parse('2026-01-01T00:00:00Z');
    markCatacombFight(foughtAt);
    expect(catacombReadyAt()).toBe(foughtAt + 1800 * 1000);
    expect(catacombSecondsLeft(foughtAt)).toBe(1800);
    expect(catacombSecondsLeft(foughtAt + 600 * 1000)).toBe(1200);
    expect(catacombSecondsLeft(foughtAt + 1800 * 1000)).toBe(0);
  });
  it('remembers the rest across a reload', () => {
    const foughtAt = Date.parse('2026-01-01T00:00:00Z');
    markCatacombFight(foughtAt);
    expect(Number(localStorage.getItem('dawn-catacomb-ready-at'))).toBe(foughtAt + 1800 * 1000);
  });
  it('prints the remaining rest as minutes and seconds', () => {
    expect(catacombCountdown(1800)).toBe('30:00');
    expect(catacombCountdown(65)).toBe('1:05');
    expect(catacombCountdown(0)).toBe('0:00');
  });
});
