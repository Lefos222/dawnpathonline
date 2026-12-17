import { describe, expect, it } from 'vitest';
import { attributeGroups, groupCost, groupValue, missionGold, missionXp, gearCatalog } from '@/lib/game-rules';
import { yuleActive } from '@/lib/yule-rules';
import { raidChance, raidWarband, raidCanMarch } from '@/lib/raid-rules';
import { foeKind, foeStrength, chestGold, mineGold } from '@/lib/foe-rules';
import { castleBuildSeconds, castleBuildings, traderRate, armyLosses, armyAttackPercent, armyPlunderPercent, armyCapacity, type CastleState } from '@/lib/castle-rules';
import { catacombStages, catacombMilestonePetals } from '@/lib/catacomb-rules';

const noon = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d, 10);
describe('winter update rules', () => {
  it('trains five attributes that together cover all twelve stats', () => {
    expect(attributeGroups.length).toBe(5);
    expect(new Set(attributeGroups.flatMap(group => [...group.stats])).size).toBe(12);
    const strength = attributeGroups[0];
    expect(groupCost({ str: 0 }, strength)).toBe(10);
    expect(groupValue({ str: 14, pen: 10 }, strength)).toBe(12);
  });
  it('runs Christmas from 13 December to 17 January the first year', () => {
    expect(yuleActive(noon(2026, 12, 12))).toBe(false);
    expect(yuleActive(noon(2026, 12, 13))).toBe(true);
    expect(yuleActive(noon(2027, 1, 17))).toBe(true);
    expect(yuleActive(noon(2027, 1, 18))).toBe(false);
  });
  it('runs Christmas every later year from 23 December to 23 January', () => {
    expect(yuleActive(noon(2027, 12, 22))).toBe(false);
    expect(yuleActive(noon(2027, 12, 23))).toBe(true);
    expect(yuleActive(noon(2028, 1, 23))).toBe(true);
    expect(yuleActive(noon(2028, 1, 24))).toBe(false);
    expect(yuleActive(noon(2028, 7, 1))).toBe(false);
  });
  it('lets a contract lean towards Gold or Experience', () => {
    expect(missionGold(30, 1, 'Elf', 'gold')).toBe(65);
    expect(missionGold(30, 1, 'Elf', 'xp')).toBe(38);
    expect(missionXp(20, 10, 'xp')).toBe(300);
    expect(missionXp(20, 10, 'gold')).toBe(120);
  });
  it('gives raids a percentage chance', () => {
    expect(raidChance(1000, 1000)).toBeGreaterThan(45);
    expect(raidChance(1000, 1000)).toBeLessThan(55);
    expect(raidChance(1300, 1000)).toBe(100);
    expect(raidChance(800, 1000)).toBe(0);
  });
  it('counts soldiers as percentages and loses some in every raid', () => {
    expect(armyAttackPercent({ vampire: 4, werewolf: 2 })).toBe(10);
    expect(armyPlunderPercent({ vampire: 4, werewolf: 2 })).toBe(6);
    expect(armyLosses(8, true)).toBe(2);
    expect(armyLosses(5, false)).toBe(3);
    const lands = { buildings: { farm: 2, barracks: 1 } } as CastleState;
    expect(armyCapacity(lands)).toBe(8);
  });
  it('adds a farm, trader, walls and barracks, and builds slower at higher levels', () => {
    for (const name of ['farm', 'trader', 'walls', 'barracks']) expect(castleBuildings).toContain(name);
    expect(castleBuildSeconds(10, 0)).toBe(Math.floor(3600 * 10 ** 1.5));
    expect(castleBuildSeconds(10, 0)).toBeGreaterThan(3 * 3600);
    expect(traderRate(1)).toBe(55);
    expect(traderRate(20)).toBe(95);
  });
  it('scatters chests and gold mines among the map enemies', () => {
    expect(foeKind(0, 0)).toBe('chest');
    expect(foeKind(-1, 2)).toBe('foe');
    expect(foeKind(0, 5)).toBe('mine');
    expect(foeKind(0, 3)).toBe('lair');
    expect(foeKind(1, 3)).toBe('camp');
    expect(foeStrength(10, 4)).toBe(741);
    expect(chestGold(1)).toBe(40);
    expect(mineGold(1)).toBe(108);
  });
  it('ends the Catacombs at one hundred stages with Petals every tenth', () => {
    expect(catacombStages).toBe(100000);
    expect(catacombMilestonePetals(9)).toBe(5);
    expect(catacombMilestonePetals(10)).toBe(0);
  });
  it('fights raids with the soldiers sent, never with the hero alone', () => {
    expect(raidCanMarch(0)).toBe(false);
    expect(raidCanMarch(1)).toBe(true);
    expect(raidWarband(1000, armyAttackPercent({ vampire: 5, werewolf: 4 }))).toBe(1140);
    // Ghouls only loot, gargoyles and death knights hit hardest; the numbers match dawn_soldiers() in the database.
    expect(armyAttackPercent({ ghoul: 3, banshee: 1, gargoyle: 2, knight: 1 })).toBe(17);
    expect(armyPlunderPercent({ ghoul: 3, banshee: 1, gargoyle: 2, knight: 1 })).toBe(18);
    expect(raidWarband(1000, 17)).toBe(1170);
  });
  it('lets every piece of equipment reach the shops and the drops', () => {
    for (const item of gearCatalog) { expect([1, 5, 12, 25]).toContain(item.requiredLevel); expect(item.tier).toBeLessThanOrEqual(3); }
    expect(gearCatalog[260]?.name).toBe('Executioner’s Glaive');
    expect(gearCatalog[291]?.name).toBe('Frostbitten Fur Cape');
  });
  it('holds thirty-two more pieces of equipment', () => {
    expect(gearCatalog).toHaveLength(1156);
    expect(gearCatalog[228]?.name).toBe('Butcher’s Greataxe');
    expect(gearCatalog[259]?.name).toBe('Yule Wolf Mantle');
  });
});
