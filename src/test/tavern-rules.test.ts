import {describe,it,expect} from 'vitest';
import {guardGold,validGuardHours,guardHours,tavernGear,missionDropChance} from '@/lib/tavern-rules';
import {gearCatalog,shopAvailable} from '@/lib/game-rules';
describe('Inn expansion',()=>{
 it('allows a chosen whole-hour guard duration from one to ten hours',()=>{expect(guardHours).toEqual([1,2,3,4,5,6,7,8,9,10]);for(const value of [0,11,1.5,NaN])expect(validGuardHours(value)).toBe(false);});
 it('pays 35 Gold per guarded hour at level 1, growing gently with level',()=>{expect(guardGold(1,1)).toBe(35);expect(guardGold(30,1)).toBeLessThan(35*10);expect(guardGold(1,0)).toBe(0);});
 it('drops campaign gear on forty percent of victorious missions',()=>expect(missionDropChance).toBe(.40));
 it('adds two distinct equipment choices per class without moving saved IDs',()=>{expect(gearCatalog).toHaveLength(1156);expect(gearCatalog[159]?.name).toBe('Sovereign Nightfang Mantle');expect(gearCatalog[187]?.name).toBe('Wingstep Boots');for(const name of ['Bloodwarrior','Necromancer','Plague Bringer','Shadow Assassin'])expect(tavernGear.filter(item=>item.class===name)).toHaveLength(2);expect(new Set(tavernGear.map(item=>item.art)).size).toBe(8);});
 it('rotates every new item while preserving the thirty-minute stock rule',()=>{for(let index=188;index<196;index++)expect([shopAvailable(index,0),shopAvailable(index,1)].filter(Boolean)).toHaveLength(1);expect(shopAvailable(1156,0)).toBe(false);});
});