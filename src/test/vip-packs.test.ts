import { describe, expect, it } from 'vitest';
import { vipPacks, vipPetals } from '@/lib/hooded-rules';

describe('the Hooded One’s VIP packs', () => {
  it('lists the four packs with their length and price', () => {
    expect(vipPacks.map(pack => [pack.name, pack.days, pack.euros])).toEqual([
      ['VIP Special Pack', 28, 8.99],
      ['VIP Premium', 14, 9.99],
      ['VIP Petal Collector', 14, 2.99],
      ['VIP Petal Farmer', 28, 24.99],
    ]);
  });
  it('hands out Petals up front and then every day', () => {
    expect(vipPetals(vipPacks[2]!)).toBe(50 + 5 * 14);
    expect(vipPetals(vipPacks[3]!)).toBe(500 + 10 * 28);
    expect(vipPetals(vipPacks[0]!)).toBe(0);
  });
});
