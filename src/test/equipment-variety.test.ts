import {describe,it,expect} from 'vitest';
import {additionalGear,equipmentVariety} from '@/lib/equipment-variety';
import {gearCatalog,shopAvailable} from '@/lib/game-rules';
describe('class equipment variety',()=>{
 for(const group of equipmentVariety) {
  it(`adds seven distinct options for ${group.class}`,()=>{
   const items=additionalGear.filter(item=>item.class===group.class);
   expect(items).toHaveLength(7);
   expect(new Set(items.map(item=>item.name)).size).toBe(7);
   expect(new Set(items.map(item=>item.art)).size).toBe(7);
   expect(items.some(item=>item.slot==='Main Hand')).toBe(true);
   expect(items.some(item=>item.slot==='Chest')).toBe(true);
   expect(items.some(item=>item.slot==='Ring')).toBe(true);
  });
 }
 it('preserves old IDs and rotates all twenty-eight new options',()=>{
  expect(gearCatalog).toHaveLength(228);
  expect(gearCatalog[159]?.name).toBe('Sovereign Nightfang Mantle');
  for(let index=160;index<188;index++) expect([shopAvailable(index,0),shopAvailable(index,1)].filter(Boolean)).toHaveLength(1);
   expect(shopAvailable(228,0)).toBe(false);
 });
});