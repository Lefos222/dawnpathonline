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
  expect(gearCatalog).toHaveLength(1156);
  expect(gearCatalog[159]?.name).toBe('Sovereign Nightfang Mantle');
  for(let index=160;index<188;index++) expect([shopAvailable(index,0),shopAvailable(index,1)].filter(Boolean)).toHaveLength(1);
   expect(shopAvailable(1156,0)).toBe(false);
 });
  it('appends forty dusk pieces for every class, each with its own picture', () => {
    expect(gearCatalog[292]?.name).toBe('Seraph-Slayer Greatsword');
    expect(gearCatalog[331]?.name).toBe('Hourglass of Stolen Years');
    const dusk = gearCatalog.slice(292, 332);
    expect(dusk).toHaveLength(40);
    for (const cls of ['Bloodwarrior', 'Shadow Assassin', 'Necromancer', 'Plague Bringer']) expect(dusk.filter(item => item.class === cls).length).toBeGreaterThanOrEqual(8);
    expect(new Set(dusk.map(item => item.art)).size).toBe(40);
  });
});