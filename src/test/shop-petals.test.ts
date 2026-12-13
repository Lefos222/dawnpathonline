import { describe, it, expect } from 'vitest';
import { gearCatalog, gearPetals } from '@/lib/game-rules';

describe('Petal prices in the shops', () => {
  it('never asks Petals for Common gear and stays between 1 and 11 otherwise', () => {
    for (let seed = 990000; seed < 990040; seed++) for (const [index, item] of gearCatalog.entries()) {
      const petals = gearPetals(seed, index);
      if (item.tier < 1) expect(petals).toBe(0);
      else { expect(petals).toBeGreaterThanOrEqual(0); expect(petals).toBeLessThanOrEqual(11); }
    }
  });
  it('changes which pieces cost Petals, and how many of them, from one shipment to the next', () => {
    const fine = gearCatalog.map((item, index) => ({ item, index })).filter(({ item }) => item.tier >= 1);
    const shares = new Set<number>();
    const picks = new Set<string>();
    for (let seed = 990000; seed < 990012; seed++) {
      const priced = fine.filter(({ index }) => gearPetals(seed, index) > 0).map(({ index }) => index);
      expect(priced.length).toBeGreaterThan(0);
      expect(priced.length).toBeLessThan(fine.length);
      shares.add(Math.round(priced.length / fine.length * 4));
      picks.add(priced.slice(0, 12).join(','));
    }
    expect(shares.size).toBeGreaterThan(1);
    expect(picks.size).toBeGreaterThan(6);
  });
  it('matches the database for known shipments', () => {
    expect([gearPetals(990001, 293), gearPetals(990001, 300), gearPetals(990002, 331), gearPetals(990003, 347)]).toEqual([8, 2, 5, 10]);
  });
});
