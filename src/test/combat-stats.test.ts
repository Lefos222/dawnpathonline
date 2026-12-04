import { describe, expect, it } from 'vitest';
import { arenaRecord, artDamage, bloodlineArts, combatStats, honorTier, honorTierProgress, nextHonorTier } from '@/lib/combat-stats';
import type { Character } from '@/lib/game-rules';

function hero(overrides: Partial<Character> = {}): Character {
  return {
    id: 'c', name: 'Nyx', race: 'Vampire', class: 'Bloodwarrior', gender: 'Female', level: 14, xp: 320, gold: 100, bloodstones: 5,
    blood_energy: 74, attributes: { str: 42, agi: 24, mag: 18, vit: 36, lck: 22, wis: 16, pre: 20, spd: 19, arm: 31, res: 17, pen: 14, lee: 12 },
    bought: {}, attribute_points: 7, activity: null, completed_missions: 23, inventory: [], mount: null, daily_streak: 0, daily_date: null,
    shop_sold: [], refill_count: 0, equipment: {}, honor: 184, arena_ready_at: null, potion_inventory: {}, potion_buffs: {}, ...overrides,
  };
}

describe('derived combat profile', () => {
  it('matches the duel formulas for health, attack, critical and warding', () => {
    const stats = combatStats(hero());
    expect(stats.maxHp).toBe(2835);
    expect(stats.attack).toBe(197);
    expect(stats.critChance).toBeCloseTo(0.21, 5);
    expect(stats.critDamage).toBeCloseTo(2.06, 5);
    expect(stats.evasion).toBeCloseTo(43 / 300, 5);
    expect(stats.warding).toBeCloseTo(48 / 2800, 5);
    expect(stats.rating).toBe(271);
  });

  it('uses the class weapon stat and caps the defensive percentages', () => {
    const assassin = combatStats(hero({ class: 'Shadow Assassin', race: 'Elf', attributes: { str: 10, agi: 400, mag: 10, vit: 10, lck: 400, wis: 10, pre: 400, spd: 400, arm: 900, res: 900, pen: 0, lee: 0 } }));
    expect(assassin.attack).toBe(Math.floor((10 + 28) * (1 + 400 / 10)));
    expect(assassin.critChance).toBeCloseTo(0.55, 5);
    expect(assassin.evasion).toBeLessThanOrEqual(1);
    expect(assassin.warding).toBeCloseTo(1800 / 2800, 5);
    expect(assassin.lifesteal).toBe(0);
  });

  it('estimates the class art from the real base attack', () => {
    const stats = combatStats(hero());
    expect(bloodlineArts['Bloodwarrior']?.name).toBe('Blood Cleave');
    expect(artDamage(hero(), stats)).toBe(295);
  });
});

describe('arena honor tiers', () => {
  it('promotes through the five tiers and never regresses', () => {
    expect(honorTier(0).name).toBe('Ashen');
    expect(honorTier(50).name).toBe('Blooded');
    expect(honorTier(184).name).toBe('Crimson');
    expect(honorTier(9999).name).toBe('Sovereign');
    expect(nextHonorTier(184)?.name).toBe('Warlord');
    expect(nextHonorTier(600)).toBeNull();
    expect(honorTierProgress(184)).toBeCloseTo(34 / 150, 5);
  });

  it('counts recorded duels as wins and losses', () => {
    expect(arenaRecord([
      { id: '1', victory: true, honor: 20, gold: 350, createdAt: '', opponent: null },
      { id: '2', victory: false, honor: -10, gold: 0, createdAt: '', opponent: null },
      { id: '3', victory: true, honor: 20, gold: 350, createdAt: '', opponent: null },
    ])).toEqual({ wins: 2, losses: 1 });
  });
});
