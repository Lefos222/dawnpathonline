import { describe, it, expect } from 'vitest';
import { seasonNumber, seasonStart, seasonEnd, seasonDaysLeft } from '@/lib/season-rules';

describe('four-month seasons', () => {
  it('starts a new season every four months', () => {
    expect(seasonNumber(new Date('2026-12-16T23:00:00Z'))).toBe(1);
    expect(seasonNumber(new Date('2026-12-31T23:59:59Z'))).toBe(1);
    expect(seasonNumber(new Date('2027-01-01T00:00:00Z'))).toBe(2);
    expect(seasonNumber(new Date('2027-04-30T12:00:00Z'))).toBe(2);
    expect(seasonNumber(new Date('2027-05-01T00:00:00Z'))).toBe(3);
    expect(seasonNumber(new Date('2027-09-01T00:00:00Z'))).toBe(4);
  });
  it('gives each season exactly four months', () => {
    expect(seasonStart(1).toISOString()).toBe('2026-09-01T00:00:00.000Z');
    expect(seasonEnd(1).toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(seasonEnd(2).toISOString()).toBe('2027-05-01T00:00:00.000Z');
    expect(seasonEnd(3).toISOString()).toBe('2027-09-01T00:00:00.000Z');
    expect(seasonDaysLeft(1, new Date('2026-12-31T00:00:00Z'))).toBe(1);
  });
});
