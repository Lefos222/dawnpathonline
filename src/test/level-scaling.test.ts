import { describe, it, expect } from 'vitest';
import { goldScale, missionGold, gearPrice, gearCatalog } from '@/lib/game-rules';
import { heartPacks, heartPackBonus } from '@/lib/hooded-rules';
import { covenUpgradeCost } from '@/lib/social-types';

describe('Gold grows gently with level', () => {
  it('keeps level 1 rewards as they were', () => { expect(goldScale(1)).toBe(1); expect([30, 55, 85].map(g => missionGold(g, 1, 'Elf'))).toEqual([50, 75, 105]); expect(gearPrice(1, 0)).toBe(90); });
  it('keeps a level 30 hero in the hundreds per mission, not thousands', () => { expect(missionGold(85, 30, 'Elf')).toBeLessThan(1000); expect(missionGold(85, 30, 'Elf')).toBeGreaterThan(missionGold(85, 29, 'Elf') - 1); });
  it('prices the cheapest shop piece near one hard mission at any level', () => { for (const level of [1, 10, 30, 100]) expect(gearPrice(level, 0)).toBeLessThan(missionGold(85, level, 'Elf') * 1.2); });
  it('appends sixteen forge pieces after the existing catalog', () => { expect(gearCatalog[196]?.name).toBe('Bonecrusher Maul'); expect(gearCatalog[211]?.name).toBe('Widowsilk Amulet'); });
});
describe('The Hooded One', () => {
  it('lists Hearts from 10 € to 300 €', () => { expect(heartPacks[0]).toMatchObject({ hearts: 50, euros: 10 }); expect(heartPacks[1]).toMatchObject({ hearts: 150, euros: 25 }); expect(heartPacks.at(-1)?.euros).toBe(300); });
  it('never gives a worse rate for a bigger pouch', () => { for (let i = 1; i < heartPacks.length; i++) expect(heartPackBonus(heartPacks[i]!)).toBeGreaterThanOrEqual(heartPackBonus(heartPacks[i - 1]!)); });
});
describe('Coven', () => { it('upgrades for 250 Gold per level from the treasury', () => { expect(covenUpgradeCost(3)).toBe(750); }); });
import { hoodedAmount, hoodedWares, hoodedPackName } from '@/lib/hooded-rules';
describe('The Hooded One’s other wares', () => {
  it('offers Hearts, Red Petals and Gold', () => { expect(hoodedWares.map(w => w.ware)).toEqual(['hearts', 'petals', 'gold']); });
  it('gives twice the Hearts in Petals and level-weighed Gold', () => { expect(hoodedAmount('petals', heartPacks[0]!, 9)).toBe(100); expect(hoodedAmount('gold', heartPacks[0]!, 1)).toBe(1000); expect(hoodedAmount('gold', heartPacks[0]!, 30)).toBeGreaterThan(1000); expect(hoodedPackName('gold', 2)).toBe('A Pouch of Gold'); });
});
