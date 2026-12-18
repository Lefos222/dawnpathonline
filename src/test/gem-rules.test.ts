import { describe, expect, it } from 'vitest';
import { enchantGain, enchantGold, gemBonus, gemDigCost, gemMineLevel, gemPouch, gemUnlockLevel, weaponSockets } from '@/lib/gem-rules';
import { bloodRefillAmount, dailyBloodRefills, petalRefillCost, refillRemaining, gearCatalog, catalogStatLabel } from '@/lib/game-rules';

describe('gems, enchanting and the Innkeeper’s Blood', () => {
  it('opens the Gemwright at level 50 and deepens the mine every twenty levels without end', () => {
    expect(gemUnlockLevel).toBe(50); expect(gemMineLevel(50)).toBe(1); expect(gemMineLevel(69)).toBe(1); expect(gemMineLevel(70)).toBe(2); expect(gemMineLevel(1050)).toBe(51);
  });
  it('gives three free digs a day, then charges 2 Petals', () => { expect(gemDigCost(2)).toBe(0); expect(gemDigCost(3)).toBe(2); });
  it('grows a gem by three points a level', () => { expect(gemBonus(1)).toBe(5); expect(gemBonus(4)).toBe(14); });
  it('reads the pouch and ignores unknown or empty entries', () => { expect(gemPouch({ 'ruby:2': 3, 'coal:1': 4, 'opal:1': 0 })).toEqual([{ key: 'ruby:2', kind: 'ruby', level: 2, count: 3 }]); });
  it('gives a weapon at most two sockets', () => expect(weaponSockets).toBe(2));
  it('prices an enchantment by the weapon’s power and its enchantments so far', () => {
    expect(enchantGold({ stat: 'str', bonus: 40 })).toBe(600); expect(enchantGold({ stat: 'str', bonus: 40, stats: { str: 40, pen: 20 }, enchant: 2 })).toBe(2700);
    expect(enchantGain(10)).toBe(1); expect(enchantGain(60)).toBe(3);
  });
  it('sells Blood only as 25 for one Petal, ten times a day', () => { expect(bloodRefillAmount).toBe(25); expect(petalRefillCost).toBe(1); expect(dailyBloodRefills).toBe(10); expect(refillRemaining(10)).toBe(0); expect(refillRemaining(3)).toBe(7); });
  it('adds 800 pieces carrying two to four attributes', () => {
    const added = gearCatalog.slice(1406);
    expect(added).toHaveLength(800);
    for (const piece of added) { const count = 1 + (piece.extra?.length ?? 0); expect(count).toBeGreaterThanOrEqual(2); expect(count).toBeLessThanOrEqual(4); expect(new Set([piece.stat, ...(piece.extra ?? [])]).size).toBe(count); }
    expect(catalogStatLabel(10, 1406)).toContain('+');
  });
});
