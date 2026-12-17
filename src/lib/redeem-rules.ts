/**
 * Gift codes the Hooded One honours. Display only: the database redeems a code once per account
 * and pays the gift itself, so switching heroes or retrying cannot pay twice.
 */
export type GiftCode = { code: string; gold: number; petals: number; hearts: number };
export const giftCodes: GiftCode[] = [{ code: 'DAWNPATHGIFT', gold: 5000, petals: 5, hearts: 10 }, { code: 'DAWNPATHINSTAGRAM', gold: 5000, petals: 0, hearts: 0 }];
/** The Instagram follow reward: the page to follow and the code the Hooded One pays for it, once per account. */
export const instagramReward = { url: 'https://www.instagram.com/dawn_path_online/', code: 'DAWNPATHINSTAGRAM', gold: 5000 };
/** Codes are typed in any case, with or without stray spaces; the database folds them the same way. */
export const normalizeGiftCode = (code: string) => code.trim().toUpperCase();
export const giftFor = (code: string) => giftCodes.find(gift => gift.code === normalizeGiftCode(code)) ?? null;
