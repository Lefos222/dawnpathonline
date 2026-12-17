export type BoardKind = 'gold' | 'xp' | 'wood' | 'stone' | 'blood' | 'petals';
export type BoardGift = { day: number; kind: BoardKind; amount: number };
const cycle: BoardKind[] = ['gold', 'xp', 'wood', 'stone', 'blood', 'gold'];
export const boardKindName: Record<BoardKind, string> = { gold: 'Gold', xp: 'Experience', wood: 'Wood', stone: 'Stone', blood: 'Blood', petals: 'Red Petals' };
/** The board's month in UTC, as the game stores it. */
export const boardMonthKey = (milliseconds: number) => new Date(milliseconds).toISOString().slice(0, 7);
export const boardToday = (milliseconds: number) => new Date(milliseconds).toISOString().slice(0, 10);
export const boardDays = (milliseconds: number) => { const d = new Date(milliseconds); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };
/**
 * The gift on square `day` of a month. Squares are claimed in order, one per day.
 * Every seventh square pays 10 Petals and the last square of the month 50; the rest
 * rotate with the month, so each new month lays the board out differently.
 * Mirrors `dawn_board` in the database, which is what actually pays.
 */
export function boardGift(milliseconds: number, day: number, level: number): BoardGift {
  const d = new Date(milliseconds);
  const seed = d.getUTCFullYear() * 12 + d.getUTCMonth() + 1;
  if (day === boardDays(milliseconds)) return { day, kind: 'petals', amount: 50 };
  if (day % 7 === 0) return { day, kind: 'petals', amount: 10 };
  const kind = cycle[(day + seed) % 6]!;
  const lvl = Math.max(1, level);
  const amount = kind === 'gold' ? Math.floor(lvl ** 0.6 * (30 + 2 * day)) : kind === 'xp' ? lvl * (8 + day) : kind === 'blood' ? 30 : 40 + 5 * day;
  return { day, kind, amount };
}
type BoardOwner = { board_month?: string | null; board_claims?: number; board_date?: string | null };
/** True when a whole day went by without a claim: the strict board then starts again from square 1. */
export const boardBroken = (owner: BoardOwner, milliseconds: number) => !!owner.board_date && owner.board_date < boardToday(milliseconds - 86400000);
/** Squares already claimed this month; a board from an earlier month, or one with a missed day, counts as empty. */
export const boardClaimed = (owner: BoardOwner, milliseconds: number) => owner.board_month === boardMonthKey(milliseconds) && !boardBroken(owner, milliseconds) ? owner.board_claims ?? 0 : 0;
export const boardClaimable = (owner: BoardOwner, milliseconds: number) => owner.board_date !== boardToday(milliseconds) && boardClaimed(owner, milliseconds) < boardDays(milliseconds);
