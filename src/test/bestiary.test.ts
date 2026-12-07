import { describe, expect, it } from 'vitest';
import { bestiary, monsterLore } from '@/lib/bestiary';
import { huntRules } from '@/lib/game-rules';
import { monsters } from '@/lib/game-assets';
import { dungeonRegions } from '@/lib/inn-rules';

describe('bestiary', () => {
  it('records every huntable creature the server knows', () => {
    expect(bestiary).toHaveLength(36);
    expect(bestiary.map((entry) => entry.name)).toEqual(monsters.map((monster) => monster.name));
  });

  it('gives every creature field notes and a region', () => {
    for (const entry of bestiary) {
      expect(entry.lore.length).toBeGreaterThan(20);
      expect(dungeonRegions).toContain(entry.region);
      expect(entry.image).toBeTruthy();
    }
    expect(monsterLore).toHaveLength(bestiary.length);
  });

  it('groups the twelve regions in runs of three', () => {
    expect(bestiary[0]?.region).toBe(dungeonRegions[0]);
    expect(bestiary[2]?.region).toBe(dungeonRegions[0]);
    expect(bestiary[3]?.region).toBe(dungeonRegions[1]);
    expect(bestiary[23]?.region).toBe(dungeonRegions[7]);
    expect(bestiary[35]?.region).toBe(dungeonRegions[11]);
  });

  it('matches the hunt rules used by the dungeon floor', () => {
    const entry = bestiary[5];
    if (!entry) throw new Error('missing entry');
    expect(huntRules(3, entry.index)).toEqual(huntRules(3, 5));
    expect(huntRules(3, 5).requiredLevel).toBe(4);
  });
});
