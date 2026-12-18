import { describe, expect, it } from 'vitest';
import { validName, cleanName, xpRequired, attributeCost, instantCost, regenerateEnergy, missionDefinitions, statDefinitions, classPrimaryStats, equipmentSlots, backpackCapacity, backpackHasSpace, missionAwaitingSpace, gearCatalog, gearPrice, arenaCooldownSeconds, gearBonus, huntRules,adventureCost,dailyBloodRefills,bloodRefillAmount,refillRemaining,petalRefillAmount,petalRefillCost,refillIsFree,refillEnergy,refillPrice,potionPrice,potionBonus,missionGoldBase,secondaryGearBonus,itemStats,itemStatLabel,itemPower,catalogStatLabel } from '@/lib/game-rules';
describe('DAWN PATH rules', () => {
  it('charges zero Gold for adventure completion',()=>expect(adventureCost).toBe(0));
  it('allows exactly two daily refills',()=>{expect(dailyBloodRefills).toBe(2);expect(refillRemaining(0)).toBe(2);expect(refillRemaining(1)).toBe(1);expect(refillRemaining(2)).toBe(0);});
  it('restores exactly 50 Blood per refill',()=>expect(bloodRefillAmount).toBe(50));
  it('sells 20 more Blood for one Red Petal once the free refills are spent',()=>{expect(petalRefillCost).toBe(1);expect(petalRefillAmount).toBe(20);expect(refillIsFree(0)).toBe(true);expect(refillIsFree(1)).toBe(true);expect(refillIsFree(2)).toBe(false);expect(refillEnergy(0)).toBe(50);expect(refillEnergy(2)).toBe(20);expect(refillPrice(0)).toBe(0);expect(refillPrice(2)).toBe(1);});
  it('scales potion cost and potency with player level',()=>{expect(potionPrice(1)).toBe(40);expect(potionPrice(10)).toBe(400);expect(potionBonus(1)).toBe(3);expect(potionBonus(10)).toBe(20);});
  it('gives every class ten equipment positions',()=>{expect(equipmentSlots).toEqual(['Head','Chest','Gloves','Boots','Main Hand','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak']);expect(new Set(equipmentSlots).size).toBe(10);});
  it('limits the independent backpack to exactly ten spaces',()=>{expect(backpackCapacity).toBe(10);expect(backpackHasSpace(9)).toBe(true);expect(backpackHasSpace(10)).toBe(false);});
  it('pauses a finished mission while the backpack is full',()=>{const done={type:'mission',name:'Clear the Forgotten Crypt',ends:'2026-01-01T00:00:00Z',gold:1};expect(missionAwaitingSpace(done,0,10)).toBe(true);expect(missionAwaitingSpace(done,0,9)).toBe(false);expect(missionAwaitingSpace(done,30,10)).toBe(false);expect(missionAwaitingSpace({...done,type:'watch'},0,10)).toBe(false);expect(missionAwaitingSpace(null,0,10)).toBe(false);});
  it('offers weapons armor rings and relics that fit loadout positions',()=>{for(const item of gearCatalog)expect(equipmentSlots.some(slot=>slot===item.slot)).toBe(true);expect(gearPrice(1,0)).toBe(90);expect(gearPrice(2,5)).toBe(Math.floor(2**0.6*165));});
  it('preserves the original ten-slot collections for every class in four level-gated tiers',()=>{const original=gearCatalog.slice(0,160);expect(original).toHaveLength(160);for(const name of Object.keys(classPrimaryStats).filter(each=>each!=='MageKnight'))for(const tier of [0,1,2,3]){const items=original.filter(i=>i.class===name&&i.tier===tier);expect(items).toHaveLength(10);expect(new Set(items.map(i=>i.slot)).size).toBe(10);expect(items[0]?.requiredLevel).toBe([1,5,12,25][tier]);}});
  it('sells shop equipment at the buyer’s own level, with rarer tiers costing more',()=>{expect(gearPrice(1,40)).toBe(157);expect(gearBonus(1,40)).toBe(4);expect(gearBonus(30,0)).toBe(31);expect(gearPrice(12,80)).toBe(Math.floor(12**0.6*90*2.5));expect(gearBonus(12,80)).toBe(17);});
  it('preserves dungeon Gold pacing and level gates',()=>{expect(huntRules(1,0)).toEqual({requiredLevel:1,seconds:300,energy:5,gold:20,xp:6});expect(huntRules(10,17)).toEqual({requiredLevel:16,seconds:1065,energy:10,gold:880,xp:140});});
  it('paces mission XP at twelve twenty and thirty-two per level',()=>{expect(missionDefinitions.map(m=>m.xp)).toEqual([12,20,32]);expect(missionGoldBase).toBe(20);});
  it('keeps the early levels short and stretches the later ones',()=>{for(const level of [2,3,5,9,11])expect(xpRequired(level)).toBeGreaterThan(xpRequired(level-1));expect(xpRequired(1)).toBeLessThan(64);expect(xpRequired(2)/xpRequired(1)).toBeGreaterThan(2);});
  it('keeps the player Arena cooldown at ten minutes',()=>{expect(arenaCooldownSeconds).toBe(600);});
  it('offers exactly twelve independently trainable stats to every class',()=>{expect(statDefinitions.length).toBe(12);expect(new Set(statDefinitions.map(s=>s.key)).size).toBe(12);for(const keys of Object.values(classPrimaryStats))for(const k of keys)expect(statDefinitions.some(s=>s.key===k)).toBe(true);});
  it('continues increasing XP requirements beyond the old level cap',()=>{expect(xpRequired(151)).toBeGreaterThan(xpRequired(150));expect(xpRequired(1000)).toBe(Math.floor(40*1000**1.4));});
  it('accepts letters, numbers and single spaces in 3–16 characters', () => { expect(validName('Nyx')).toBe(true); expect(validName('Dark Lady')).toBe(true); expect(validName('Ab')).toBe(false); expect(validName('a'.repeat(17))).toBe(false); expect(validName(' Dark Lady')).toBe(false); expect(validName('Dark  Lady')).toBe(false); expect(validName('Dark-Lady')).toBe(false); });
  it('trims and collapses the spaces a player types into a name', () => { expect(cleanName('  Dark   Lady ')).toBe('Dark Lady'); expect(validName(cleanName('  Dark   Lady '))).toBe(true); });
  it('requires floor(40 × level^1.4) XP', () => { expect(xpRequired(1)).toBe(40); expect(xpRequired(10)).toBe(Math.floor(40 * 10 ** 1.4)); });
  it('prices each purchased attribute independently', () => { expect(attributeCost(0)).toBe(5); expect(attributeCost(1)).toBe(7); });
  it('regenerates one energy per five minutes and stops at 100', () => { expect(regenerateEnergy(90,299)).toBe(90); expect(regenerateEnergy(90,300)).toBe(91); expect(regenerateEnergy(99,600)).toBe(100); });
  it('rounds instant completion up per remaining five minutes', () => { expect(instantCost(301)).toBe(2); expect(instantCost(300)).toBe(1); expect(instantCost(0)).toBe(0); });
  it('uses the prescribed mission durations and energy', () => { expect(missionDefinitions.map(m => [m.minutes,m.energy])).toEqual([[5,5],[10,10],[15,15]]); });
  it('rolls a second stat on roughly every third piece of gear',()=>{
    const doubled=gearCatalog.filter(item=>item.secondary);
    expect(doubled.length).toBe(469);
    for(const [index,item] of gearCatalog.entries()){
      expect(!!item.secondary).toBe(index%3===0);
      if(item.secondary)expect(item.secondary).not.toBe(item.stat);
    }
  });
  it('reads one or two stats off an item and halves the second bonus',()=>{
    expect(itemStats({stat:'str',bonus:9})).toEqual([{stat:'str',bonus:9}]);
    expect(itemStats({stat:'str',bonus:9,stats:{str:9,pen:4}})).toEqual([{stat:'str',bonus:9},{stat:'pen',bonus:4}]);
    expect(itemStatLabel({stat:'str',bonus:9,stats:{str:9,vit:4}})).toBe('+9 Strength · +4 Constitution');
    expect(itemPower({stat:'str',bonus:9,stats:{str:9,vit:4}})).toBe(13);
    expect(secondaryGearBonus(12,80)).toBe(8);
  });
  it('previews both stats on the shop pieces that roll twice',()=>{
    expect(catalogStatLabel(1,0)).toBe('+3 Strength');
    expect(catalogStatLabel(1,1)).toBe('+2 Constitution');
  });
});