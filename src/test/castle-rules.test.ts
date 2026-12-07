import { describe, expect, it } from 'vitest';
import { castleCost, castleBuildSeconds, castleStorageCap, castleGatherAmount, castleFinishPetals, castlePending, castleBlocker, castleRate, type CastleState } from '@/lib/castle-rules';
import { wheelSegments, wheelSegmentFor, wheelCost, wheelSpinsLeft, wheelStopAngle } from '@/lib/wheel-rules';

const at = '2026-01-01T00:00:00.000Z';
const castle = (over: Partial<CastleState> = {}): CastleState => ({ wood: 60, stone: 60, buildings: {}, wood_at: at, stone_at: at, gold_at: at, xp_at: at, construction: null, ...over });

describe('castle rules', () => {
  it('prices the first Keep within the starting 60 Wood and 60 Stone', () => {
    expect(castleCost('keep', 1)).toEqual({ wood: 40, stone: 50, gold: 100 });
    expect(castleBlocker(castle(), 'keep', 100)).toBeNull();
    expect(castleBlocker(castle(), 'keep', 99)).toBe('Not enough Gold');
  });
  it('keeps every other building at or below the Keep', () => {
    expect(castleBlocker(castle(), 'lumber', 1000)).toBe('Raise your Keep first');
    expect(castleBlocker(castle({ buildings: { keep: 1 } }), 'lumber', 1000)).toBeNull();
    expect(castleBlocker(castle({ buildings: { keep: 1, lumber: 1 }, wood: 999, stone: 999 }), 'lumber', 1000)).toBe('Raise your Keep first');
  });
  it('allows one construction at a time', () => {
    expect(castleBlocker(castle({ construction: { building: 'keep', level: 1, started: at, ends: at } }), 'keep', 1000)).toBe('Your builders are busy');
  });
  it('builds 5% faster per Thrall Quarters level, up to half the time', () => {
    expect(castleBuildSeconds(1, 0)).toBe(60);
    expect(castleBuildSeconds(1, 2)).toBe(54);
    expect(castleBuildSeconds(1, 20)).toBe(30);
  });
  it('stores 300 plus 400 per Storehouse level and gathers 12 plus 4 per source level', () => {
    expect(castleStorageCap(0)).toBe(300);
    expect(castleStorageCap(3)).toBe(1500);
    expect(castleGatherAmount(0)).toBe(12);
    expect(castleGatherAmount(5)).toBe(32);
  });
  it('lets the Storehouse always hold the next Keep level', () => {
    for (let level = 1; level <= 20; level++) { const cost = castleCost('keep', level); expect(Math.max(cost.wood, cost.stone)).toBeLessThanOrEqual(castleStorageCap(level - 1)); }
  });
  it('produces by the hour and stops growing after eight hours', () => {
    const lands = castle({ buildings: { lumber: 2, vault: 1 } });
    const start = Date.parse(at);
    expect(castleRate('lumber', 2, 7)).toBe(60);
    expect(castlePending(lands, 'lumber', 7, start + 3600000)).toBe(60);
    expect(castlePending(lands, 'lumber', 7, start + 30 * 3600000)).toBe(480);
    expect(castlePending(lands, 'vault', 7, start + 3600000)).toBe(Math.floor(10 * 7 ** 0.6));
    expect(castlePending(lands, 'quarry', 7, start + 3600000)).toBe(0);
  });
  it('charges one Petal per five minutes left to finish now', () => {
    expect(castleFinishPetals(1)).toBe(1);
    expect(castleFinishPetals(300)).toBe(1);
    expect(castleFinishPetals(301)).toBe(2);
  });
});

describe('wheel of fate rules', () => {
  it('has eight fates whose chances add up to 100', () => {
    expect(wheelSegments).toHaveLength(8);
    expect(wheelSegments.reduce((sum, s) => sum + s.chance, 0)).toBe(100);
  });
  it('maps rolls to segments by their chances', () => {
    expect(wheelSegmentFor(0)).toBe(0);
    expect(wheelSegmentFor(23.9)).toBe(0);
    expect(wheelSegmentFor(24)).toBe(1);
    expect(wheelSegmentFor(97.9)).toBe(6);
    expect(wheelSegmentFor(98)).toBe(7);
    expect(wheelSegmentFor(99.99)).toBe(7);
  });
  it('gives one free spin a day, then 10 Petals each, ten spins at most', () => {
    expect(wheelCost(0)).toBe(0);
    expect(wheelCost(1)).toBe(10);
    expect(wheelSpinsLeft(0)).toBe(10);
    expect(wheelSpinsLeft(10)).toBe(0);
  });
  it('stops the won segment under the pointer', () => {
    expect((wheelStopAngle(0) + 22.5) % 360).toBe(0);
    expect((wheelStopAngle(3) + 3 * 45 + 22.5) % 360).toBe(0);
  });
});
