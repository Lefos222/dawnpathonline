import { describe, expect, it } from 'vitest';
import { gemMeldLevels, forgedStats, reforgeCost, salvageIron, enchantGain, enchantGold, gemBonus, gemDigCost, gemMineLevel, gemPouch, gemUnlockLevel, weaponSockets } from '@/lib/gem-rules';
import { bloodRefillAmount, dailyBloodRefills, petalRefillCost, refillRemaining, gearCatalog, catalogStatLabel } from '@/lib/game-rules';

describe('gems, enchanting and the Innkeeper’s Blood', () => {
  it('opens the Gemwright at level 50 and deepens the mine every ten levels without end', () => {
    expect(gemUnlockLevel).toBe(50); expect(gemMineLevel(50)).toBe(1); expect(gemMineLevel(59)).toBe(1); expect(gemMineLevel(60)).toBe(2); expect(gemMineLevel(1050)).toBe(101);
  });
  it('gives three free digs a day, then charges 2 Petals', () => { expect(gemDigCost(2)).toBe(0); expect(gemDigCost(3)).toBe(2); });
  it('grows a gem by six points a level', () => { expect(gemBonus(1)).toBe(15); expect(gemBonus(4)).toBe(33); });
  it('reads the pouch and ignores unknown or empty entries', () => { expect(gemPouch({ 'ruby:2': 3, 'coal:1': 4, 'opal:1': 0 })).toEqual([{ key: 'ruby:2', kind: 'ruby', level: 2, count: 3 }]); });
  it('gives a weapon at most two sockets', () => expect(weaponSockets).toBe(2));
  it('prices an enchantment by the weapon’s power and its enchantments so far', () => {
    const blade = { id: 'a', name: 'Blade', rarity: 'Uncommon', slot: 'Main Hand', level: 60, bonus: 69, equipped: true, sell: 1, tier: 1, stat: 'wis', extra: ['pen', 'str'] };
    // The database charged 822 Gold for this very weapon and added 5, 3 and 3.
    expect(enchantGold(blade)).toBe(822); expect(enchantGold({ ...blade, enchant: 1 })).toBeGreaterThan(822);
    expect(enchantGain(69)).toBe(5); expect(enchantGain(34)).toBe(3); expect(enchantGain(5)).toBe(2);
  });
  it('sells Blood only as 25 for one Petal, ten times a day', () => { expect(bloodRefillAmount).toBe(25); expect(petalRefillCost).toBe(1); expect(dailyBloodRefills).toBe(10); expect(refillRemaining(10)).toBe(0); expect(refillRemaining(3)).toBe(7); });
  it('adds 800 pieces carrying two to four attributes', () => {
    const added = gearCatalog.slice(1406, 2206);
    expect(added).toHaveLength(800);
    for (const piece of added) { const count = 1 + (piece.extra?.length ?? 0); expect(count).toBeGreaterThanOrEqual(2); expect(count).toBeLessThanOrEqual(4); expect(new Set([piece.stat, ...(piece.extra ?? [])]).size).toBe(count); }
    expect(catalogStatLabel(10, 1406)).toContain('+');
  });
  it('melds any three loose gems of one level', () => { expect(gemMeldLevels(gemPouch({ 'ruby:2': 1, 'opal:2': 2, 'onyx:3': 2 }))).toEqual([2]); });
  it('raises an old Epic to the hero’s level at the Anvil', () => { expect(forgedStats({ stat: 'str', extra: ['vit'] }, 50, 3)).toEqual({ str: 70, vit: 35 }); expect(reforgeCost(1, 3)).toEqual({ gold: 195, iron: 8 }); expect(salvageIron(3)).toBe(15); });
});
