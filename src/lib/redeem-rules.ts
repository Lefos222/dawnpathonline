/**
 * Gift codes the Hooded One honours. Display only: the database redeems a code once per account
 * and pays the gift itself, so switching heroes or retrying cannot pay twice.
 */
export type GiftCode = { code: string; gold: number; petals: number; hearts: number };
export const giftCodes: GiftCode[] = [{ code: 'DAWNPATHGIFT', gold: 5000, petals: 5, hearts: 10 }];
/** Codes are typed in any case, with or without stray spaces; the database folds them the same way. */
export const normalizeGiftCode = (code: string) => code.trim().toUpperCase();
export const giftFor = (code: string) => giftCodes.find(gift => gift.code === normalizeGiftCode(code)) ?? null;
