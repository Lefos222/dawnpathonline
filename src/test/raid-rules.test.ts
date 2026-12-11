import { describe, expect, it } from 'vitest';
import { raidsPerDay, raidLoot, raidGold, raidPower, raidDefence, raidOdds, raidSite, raidCell, raidZoomAt, raidZoomMax, raidZoomMin, raidWheelZoom, raidCentreOn, raidBounds, raidWithin } from '@/lib/raid-rules';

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
  it('gives every cell its own spot, however many castles there are', () => {
    const spots = new Set<string>();
    for (let x = -30; x <= 30; x++) for (let y = -30; y <= 30; y++) {
      const site = raidSite({ x, y });
      expect(Math.abs(site.x - x * raidCell)).toBeLessThanOrEqual(raidCell * 0.2 + 0.001);
      expect(Math.abs(site.y - y * raidCell)).toBeLessThanOrEqual(raidCell * 0.2 + 0.001);
      spots.add(`${site.x}:${site.y}`);
    }
    expect(spots.size).toBe(61 * 61);
  });
  it('zooms around the pointer and stays inside the zoom limits', () => {
    const view = { x: 100, y: 50, z: 1 };
    const next = raidZoomAt(view, 0.5, 400, 300);
    expect((400 - next.x) / next.z).toBeCloseTo((400 - view.x) / view.z);
    expect((300 - next.y) / next.z).toBeCloseTo((300 - view.y) / view.z);
    expect(raidZoomAt(view, 99, 0, 0).z).toBe(raidZoomMax);
    expect(raidWheelZoom(1, 1e6)).toBe(raidZoomMin);
    expect(raidWheelZoom(1, -100)).toBeGreaterThan(1);
    expect(raidWheelZoom(1, -100)).toBeLessThan(1.2);
  });
  it('opens on the player\'s castle and asks only for the cells on screen', () => {
    const view = raidCentreOn({ x: 12, y: -7 }, 0.8, 1000, 600);
    const site = raidSite({ x: 12, y: -7 });
    expect(view.x + site.x * view.z).toBeCloseTo(500);
    expect(view.y + site.y * view.z).toBeCloseTo(300);
    const seen = raidBounds(view, 1000, 600);
    expect(seen.x0).toBeLessThanOrEqual(12); expect(seen.x1).toBeGreaterThanOrEqual(12);
    expect(seen.y0).toBeLessThanOrEqual(-7); expect(seen.y1).toBeGreaterThanOrEqual(-7);
    expect(seen.x1 - seen.x0).toBeLessThan(12);
    expect(raidWithin(seen, raidBounds(view, 1000, 600, 0.5))).toBe(true);
    expect(raidWithin(raidBounds(view, 1000, 600, 0.5), seen)).toBe(false);
  });
});

import { raidRegion, raidRegionOf, raidRegionsIn, raidRegionSize, raidBiomes } from '@/lib/raid-rules';
describe('world map regions', () => {
  it('gives every place the same region for every player', () => {
    expect(raidRegion(3, -7)).toEqual(raidRegion(3, -7));
    expect(raidRegion(3, -7).name).toMatch(/^The \S+ \S+$/);
  });
  it('centres the first region on the first castle and keeps a whole block of cells together', () => {
    const origin = raidRegionOf({ x: 0, y: 0 });
    expect([origin.rx, origin.ry]).toEqual([0, 0]);
    expect(raidRegionOf({ x: raidRegionSize / 2 - 1, y: -raidRegionSize / 2 }).name).toBe(origin.name);
    expect(raidRegionOf({ x: raidRegionSize / 2, y: 0 }).rx).toBe(1);
  });
  it('lists only the regions a window touches and uses every kind of land', () => {
    expect(raidRegionsIn({ x0: 0, y0: 0, x1: 1, y1: 1 })).toHaveLength(1);
    const kinds = new Set(raidRegionsIn({ x0: -80, y0: -80, x1: 80, y1: 80 }).map(region => region.biome));
    expect(kinds.size).toBe(raidBiomes.length);
  });
});
