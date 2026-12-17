/**
 * Gift codes the Hooded One honours. Display only: the database redeems a code once per account
 * and pays the gift itself, so switching heroes or retrying cannot pay twice.
 */
export type GiftCode = { code: string; gold: number; petals: number; hearts: number };
export const giftCodes: GiftCode[] = [{ code: 'DAWNPATHGIFT', gold: 5000, petals: 5, hearts: 10 }];
/** The Instagram follow reward: the page to follow and what an approved follow pays, once per account. The database pays it only when a game owner approves the request. */
export const instagramReward = { url: 'https://www.instagram.com/dawn_path_online', gold: 5000 };
/** What the game knows about this account's follow request; `requests` is filled only for a game owner. */
export type FollowState = { claim: { handle: string; status: 'pending' | 'approved' | 'rejected' } | null; claimed: boolean; admin: boolean; paid: number; requests: { account: string; handle: string; hero: string | null; asked: string }[] };
/** Codes are typed in any case, with or without stray spaces; the database folds them the same way. */
export const normalizeGiftCode = (code: string) => code.trim().toUpperCase();
export const giftFor = (code: string) => giftCodes.find(gift => gift.code === normalizeGiftCode(code)) ?? null;
