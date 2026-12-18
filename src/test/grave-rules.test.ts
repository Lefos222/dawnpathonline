import { describe, expect, it } from 'vitest';
import { graveBlocker, graveBuildSeconds, graveCost, graveDigSouls, graveFinishPetals, gravePending, graveRiteCost, graveRiteLimit, type GraveState } from '@/lib/grave-rules';
import { readPreferences, defaultPreferences } from '@/components/game/game-settings';

const empty: GraveState = { souls: 40, buildings: {}, construction: null, soulsAt: new Date(0).toISOString(), goldAt: new Date(0).toISOString(), xpAt: new Date(0).toISOString(), digs: 0, paidDigs: 0, rites: 0 };

describe('the Grave Digger', () => {
  it('prices buildings in Souls and Gold, the Crypt Heart dearest', () => {
    expect(graveCost('heart', 1, 1)).toEqual({ souls: 30, gold: 60 });
    expect(graveCost('well', 1, 1)).toEqual({ souls: 20, gold: 40 });
    expect(graveCost('well', 2, 1).souls).toBe(60);
  });
  it('lets nothing be dug deeper than the Crypt Heart', () => {
    expect(graveBlocker(empty, 'well', 1, 1000)).toBe('Deepen the Crypt Heart first');
    expect(graveBlocker(empty, 'heart', 1, 1000)).toBe('');
    expect(graveBlocker({ ...empty, buildings: { heart: 1 } }, 'well', 1, 1000)).toBe('');
  });
  it('takes half an hour for the first level and charges Petals like the Castle', () => {
    expect(graveBuildSeconds(1)).toBe(1800);
    expect(graveFinishPetals(1)).toBe(2);
    expect(graveFinishPetals(3 * 3600)).toBe(6);
  });
  it('stores eight hours of Souls at most', () => {
    const state = { ...empty, buildings: { heart: 1, well: 1 } };
    expect(gravePending(state, 'well', 1, 3_600_000)).toBe(6);
    expect(gravePending(state, 'well', 1, 100 * 3_600_000)).toBe(48);
  });
  it('makes each Rite dearer and ties their number to the Altar', () => {
    expect(graveRiteCost(0)).toBe(60);
    expect(graveRiteCost(2)).toBe(120);
    expect(graveRiteLimit(2)).toBe(6);
    expect(graveDigSouls(0)).toBe(10);
  });
});

describe('saved settings', () => {
  it('falls back to the defaults and keeps the new display choices', () => {
    expect(readPreferences(null)).toEqual(defaultPreferences);
    expect(readPreferences('not json')).toEqual(defaultPreferences);
    expect(readPreferences('{"largeText":true,"motion":false,"music":250}')).toMatchObject({ largeText: true, motion: false, music: 100 });
  });
});
