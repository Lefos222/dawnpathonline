/**
 * Gift codes the Hooded One honours. Display only: the database redeems a code once per hero
 * and pays the gift itself, so a code that is missing here can never pay twice.
 */
export type GiftCode = { code: string; gold: number; petals: number; hearts: number };
export const giftCodes: GiftCode[] = [{ code: 'DAWNPATHGIFT', gold: 5000, petals: 5, hearts: 20 }];
/** Codes are typed in any case, with or without stray spaces; the database folds them the same way. */
export const normalizeGiftCode = (code: string) => code.trim().toUpperCase();
export const giftFor = (code: string) => giftCodes.find(gift => gift.code === normalizeGiftCode(code)) ?? null;
