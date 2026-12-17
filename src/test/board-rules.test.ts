import { describe, expect, it } from 'vitest';
import { boardGift, boardDays, boardClaimed, boardClaimable, boardMonthKey } from '@/lib/board-rules';

const dec = Date.UTC(2026, 11, 7, 12);
const jan = Date.UTC(2027, 0, 1, 0, 5);
describe('the monthly daily board', () => {
  it('has one square for every day of the month', () => {
    expect(boardDays(dec)).toBe(31);
    expect(boardDays(Date.UTC(2027, 1, 10))).toBe(28);
  });
  it('pays 10 Petals on every seventh square and 50 on the last', () => {
    expect(boardGift(dec, 7, 3)).toEqual({ day: 7, kind: 'petals', amount: 10 });
    expect(boardGift(dec, 28, 3)).toEqual({ day: 28, kind: 'petals', amount: 10 });
    expect(boardGift(dec, 31, 3)).toEqual({ day: 31, kind: 'petals', amount: 50 });
  });
  it('scales Gold and Experience with level and square', () => {
    // December 2026: seed 24324, so square 1 is 24325 % 6 = 1 -> Experience, square 6 -> Gold.
    expect(boardGift(dec, 1, 4)).toEqual({ day: 1, kind: 'xp', amount: 36 });
    expect(boardGift(dec, 6, 4)).toEqual({ day: 6, kind: 'gold', amount: Math.floor(4 ** 0.6 * 42) });
    expect(boardGift(dec, 2, 4)).toEqual({ day: 2, kind: 'wood', amount: 50 });
  });
  it('lays the board out differently when the month changes', () => {
    const layout = (at: number) => Array.from({ length: 6 }, (_, i) => boardGift(at, i + 1, 1).kind).join(',');
    expect(layout(jan)).not.toBe(layout(dec));
  });
  it('allows one claim a day and starts empty in a new month', () => {
    const owner = { board_month: '2026-12', board_claims: 5, board_date: '2026-12-07' };
    expect(boardClaimed(owner, dec)).toBe(5);
    expect(boardClaimable(owner, dec)).toBe(false);
    expect(boardClaimable(owner, dec + 24 * 3600 * 1000)).toBe(true);
    expect(boardMonthKey(jan)).toBe('2027-01');
    // Strict board: a whole missed day sends the hero back to square 1.
    expect(boardClaimed(owner, dec + 24 * 3600 * 1000)).toBe(5);
    expect(boardClaimed(owner, dec + 2 * 24 * 3600 * 1000)).toBe(0);
    expect(boardClaimable(owner, dec + 2 * 24 * 3600 * 1000)).toBe(true);
    expect(boardClaimed(owner, jan)).toBe(0);
    expect(boardClaimable(owner, jan)).toBe(true);
  });
});
