import { describe, expect, it } from 'vitest';
import { darkFavor, gemBonus, gemDigCost, gemMineLevel, gemPouch, gemUnlockLevel, riteMultiplier, ritesToFavor } from '@/lib/gem-rules';

describe('gems and the Dark Altar', () => {
  it('opens the Gemwright at level 50 and deepens the mine every twenty levels without end', () => {
    expect(gemUnlockLevel).toBe(50); expect(gemMineLevel(50)).toBe(1); expect(gemMineLevel(69)).toBe(1); expect(gemMineLevel(70)).toBe(2); expect(gemMineLevel(1050)).toBe(51);
  });
  it('gives three free digs a day, then charges 2 Petals', () => { expect(gemDigCost(2)).toBe(0); expect(gemDigCost(3)).toBe(2); });
  it('grows a gem by three points a level', () => { expect(gemBonus(1)).toBe(5); expect(gemBonus(4)).toBe(14); });
  it('reads the pouch and ignores unknown or empty entries', () => { expect(gemPouch({ 'ruby:2': 3, 'coal:1': 4, 'opal:1': 0 })).toEqual([{ key: 'ruby:2', kind: 'ruby', level: 2, count: 3 }]); });
  it('raises the rite by 5% a day up to thirty days and grants favor every seventh rite', () => {
    expect(riteMultiplier(1)).toBe(1); expect(riteMultiplier(30)).toBeCloseTo(2.45); expect(riteMultiplier(90)).toBeCloseTo(2.45);
    expect(ritesToFavor(6)).toBe(1); expect(ritesToFavor(7)).toBe(7); expect(darkFavor(14)).toBe(2);
  });
});
