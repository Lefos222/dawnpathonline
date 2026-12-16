import { describe, expect, it } from 'vitest';
import { giftCodes, giftFor, normalizeGiftCode } from '@/lib/redeem-rules';

describe('the Hooded One’s gift codes', () => {
  it('pays 5,000 Gold, 5 Red Petals and 20 Hearts for DAWNPATHGIFT', () => {
    expect(giftFor('DAWNPATHGIFT')).toEqual({ code: 'DAWNPATHGIFT', gold: 5000, petals: 5, hearts: 20 });
  });
  it('folds case and stray spaces the way the database does', () => {
    expect(normalizeGiftCode('  dawnpathgift ')).toBe('DAWNPATHGIFT');
    expect(giftFor(' DawnPathGift ')).toEqual(giftCodes[0]);
  });
  it('knows no other code', () => {
    expect(giftFor('DAWNPATH')).toBeNull();
    expect(giftFor('')).toBeNull();
  });
});
