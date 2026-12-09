import { describe, expect, it } from 'vitest';
import { raidsPerDay, raidLoot, raidGold, raidPower, raidDefence, raidOdds, raidLayout } from '@/lib/raid-rules';

describe('castle raids', () => {
  it('allows three attacks a day', () => { expect(raidsPerDay).toBe(3); });
  it('carries off a fifth of the stock, limited by the room left in the Storehouse', () => {
    expect(raidLoot(1000, 5000)).toBe(200);
    expect(raidLoot(1000, 50)).toBe(50);
    expect(raidLoot(1000, -20)).toBe(0);
  });
  it('keeps the Gold bounty gentle at high levels', () => {
    expect(raidGold(1, 0)).toBe(60);
    expect(raidGold(30, 0)).toBeLessThan(500);
    expect(raidGold(30, 20)).toBeLessThan(1000);
  });
  it('measures strength from level and attributes, and walls from the Keep', () => {
    expect(raidPower(10, { strength: 12, agility: 8 })).toBe(220);
    expect(raidDefence(200, 10)).toBe(260);
  });
  it('calls only clear gaps certain', () => {
    expect(raidOdds(300, 200)).toBe('sure');
    expect(raidOdds(200, 200)).toBe('even');
    expect(raidOdds(100, 200)).toBe('hopeless');
  });
  it('lays every castle on its own cell of a world larger than the screen', () => {
    const realm = raidLayout(8);
    expect(realm.sites).toHaveLength(8);
    expect([realm.columns, realm.rows]).toEqual([3, 3]);
    expect(new Set(realm.sites.map(site => `${site.x.toFixed(2)}:${site.y.toFixed(2)}`)).size).toBe(8);
    expect(realm.sites.every(site => site.x > 0 && site.x < 100 && site.y > 0 && site.y < 100)).toBe(true);
    expect(raidLayout(20).columns).toBe(5);
    expect(raidLayout(0).sites).toHaveLength(0);
  });
});
