import { describe, expect, it } from 'vitest';
import { fineGearLevel, gearCatalog, shopSells } from '@/lib/game-rules';

describe('better gear in the shops', () => {
  const rare = gearCatalog.findIndex(item => item.tier === 2);
  const epic = gearCatalog.findIndex(item => item.tier === 3);
  const common = gearCatalog.findIndex(item => item.tier === 0);
  it('keeps Rare and Epic gear out of the shops below level 30', () => {
    expect(fineGearLevel).toBe(30);
    expect(shopSells(29, rare)).toBe(false);
    expect(shopSells(29, epic)).toBe(false);
    expect(shopSells(1, common)).toBe(true);
  });
  it('sells Rare and Epic gear from level 30', () => {
    expect(shopSells(30, rare)).toBe(true);
    expect(shopSells(30, epic)).toBe(true);
    expect(shopSells(30, common)).toBe(true);
  });
});
