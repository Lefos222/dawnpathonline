import { describe, it, expect } from 'vitest';
import { gearCatalog, maxCharacters, shopAvailable, shopSeed, shopShipmentPetals, shopStock, steeds } from '@/lib/game-rules';
import { wheelCost } from '@/lib/wheel-rules';

describe('characters, shipments, steeds and the wheel', () => {
  it('allows three characters per account', () => { expect(maxCharacters).toBe(3); });
  it('charges 1 Petal for an extra wheel spin', () => { expect(wheelCost(0)).toBe(0); expect(wheelCost(1)).toBe(1); expect(wheelCost(9)).toBe(1); });
  it('brings a new shipment for 1 Petal with different stock', () => {
    expect(shopShipmentPetals).toBe(1);
    const stock = (seed: number) => shopStock(gearCatalog.map((item, index) => ({ item, index })).filter(({ item, index }) => item.shop === 'The Armory' && shopAvailable(index, seed)), seed).map(entry => entry.index);
    expect(shopSeed(100, 0)).toBe(100);
    expect(stock(shopSeed(100, 1))).not.toEqual(stock(shopSeed(100, 0)));
  });
  it('prices the classic steed at 10,000 Gold and adds Petals to the last two', () => {
    expect(steeds[0]).toMatchObject({ name: 'Pale Mare', gold: 10000, stones: 0 });
    expect(steeds.map(s => s.gold)).toEqual([10000, 20000, 35000, 50000]);
    expect(steeds.map(s => s.stones > 0)).toEqual([false, false, true, true]);
  });
  it('appends sixteen relic pieces after the existing catalog', () => { expect(gearCatalog).toHaveLength(1156); expect(gearCatalog[212]?.name).toBe('Gravetide Halberd'); expect(gearCatalog[227]?.name).toBe('Vampire Lord’s Mantle'); expect(gearCatalog[213]?.secondary).toBe('pen'); expect(gearCatalog[216]?.secondary).toBe('vit'); });
});
