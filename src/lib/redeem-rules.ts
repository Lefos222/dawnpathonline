/**
 * Gift codes the Hooded One honours. Display only: the database redeems a code once for each hero of an account (three heroes at most)
 * and pays the gift itself, so switching heroes or retrying cannot pay twice.
 */
export type GiftCode = { code: string; gold: number; petals: number; hearts: number };
export const giftCodes: GiftCode[] = [{ code: 'DAWNPATHGIFT', gold: 5000, petals: 5, hearts: 10 }];
/** The Instagram follow reward: the page to follow and what it pays each hero. The database pays it when the player sends their Instagram name. */
export const instagramReward = { url: 'https://www.instagram.com/dawn_path_online', gold: 5000 };
/** What the game knows about the follow reward: the account's Instagram name (`claim`) and whether the active hero was paid (`claimed`). */
export type FollowState = { claim: { handle: string; status: 'pending' | 'approved' | 'rejected' } | null; claimed: boolean; admin: boolean; paid: number; requests: { account: string; handle: string; hero: string | null; asked: string }[] };
/** Codes are typed in any case, with or without stray spaces; the database folds them the same way. */
export const normalizeGiftCode = (code: string) => code.trim().toUpperCase();
export const giftFor = (code: string) => giftCodes.find(gift => gift.code === normalizeGiftCode(code)) ?? null;
