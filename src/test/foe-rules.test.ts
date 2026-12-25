import { describe, expect, it } from 'vitest';
import { foesPerDay, foeRank, siteGuard, battleOdds, foeGold, foesIn, foeDropChance } from '@/lib/foe-rules';
import { raidBiomes, raidRegion } from '@/lib/raid-rules';

describe('world map enemies', () => {
  it('allows twenty hunts a day', () => expect(foesPerDay).toBe(20));
  it('ranks an enemy by where it stands, also on negative ground', () => {
    expect(foeRank(0, 0)).toBe(0);
    expect(foeRank(1, 0)).toBe(1);
    expect(foeRank(0, 6)).toBe(2);
    expect(foeRank(7, 0)).toBe(3);
    expect(foeRank(-3, 0)).toBe(4);
  });
  it('grows enemies with level, not with the hero’s gear', () => {
    expect(siteGuard({ x: 1, y: 0, kind: 'foe', rank: 1 }, 10)).toEqual({ health: 910, attack: 316 });
    expect(battleOdds({ attack: 1000, health: 9000 }, { attack: 316, health: 910 })).toBe('sure');
    expect(battleOdds({ attack: 50, health: 300 }, { attack: 316, health: 910 })).toBe('hopeless');
    expect(foeGold(1, 0)).toBe(18);
    expect(foeDropChance(3)).toBe(0.35);
  });
  it('never runs out of enemies far from home', () => {
    expect(foesIn({ x0: 90000, y0: -90000, x1: 90040, y1: -89960 }).length).toBeGreaterThan(100);
  });
  it('has twelve kinds of land', () => {
    expect(raidBiomes.length).toBe(12);
    const seen = new Set<string>();
    for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) seen.add(raidRegion(x, y).biome);
    expect(seen.size).toBe(12);
  });
});
