import { describe, expect, it } from 'vitest';
import { weekendActive, weekendAmount, weekendCountdown, weekendEndsIn, weekendGold, weekendHeartChance, weekendStartsIn, weekendXp } from '@/lib/weekend-rules';

// 5 December 2026 is a Saturday; the event runs until Monday 00:00 UTC.
const saturday = Date.UTC(2026, 11, 5, 12);
const sunday = Date.UTC(2026, 11, 6, 12);
const monday = Date.UTC(2026, 11, 7, 12);
const friday = Date.UTC(2026, 11, 4, 12);
const hour = 3600000;

describe('weekend event', () => {
  it('runs from Saturday 00:00 to Monday 00:00 UTC', () => {
    expect(weekendActive(Date.UTC(2026, 11, 5, 0))).toBe(true);
    expect(weekendActive(saturday)).toBe(true);
    expect(weekendActive(sunday)).toBe(true);
    expect(weekendActive(Date.UTC(2026, 11, 7, 0) - 1)).toBe(true);
    expect(weekendActive(Date.UTC(2026, 11, 7, 0))).toBe(false);
    expect(weekendActive(friday)).toBe(false);
    expect(weekendActive(monday)).toBe(false);
  });

  it('adds 15% Gold and XP only while it runs', () => {
    expect(weekendGold(100, saturday)).toBe(115);
    expect(weekendXp(100, sunday)).toBe(115);
    expect(weekendAmount(30, saturday)).toBe(34);
    expect(weekendGold(0, saturday)).toBe(0);
    expect(weekendGold(100, monday)).toBe(100);
    expect(weekendXp(100, friday)).toBe(100);
  });

  it('lifts the Heart drop chance on the weekend', () => {
    expect(weekendHeartChance(saturday)).toBe(0.65);
    expect(weekendHeartChance(sunday)).toBe(0.65);
    expect(weekendHeartChance(monday)).toBe(0.45);
  });

  it('counts down to Monday night, then to the next Saturday', () => {
    expect(weekendEndsIn(saturday)).toBe(36 * hour);
    expect(weekendEndsIn(sunday)).toBe(12 * hour);
    expect(weekendStartsIn(friday)).toBe(12 * hour);
    expect(weekendStartsIn(monday)).toBe(108 * hour);
  });

  it('writes a short countdown', () => {
    expect(weekendCountdown(36 * hour)).toBe('1d 12h');
    expect(weekendCountdown(3.5 * hour)).toBe('3h 30m');
    expect(weekendCountdown(45 * 60000)).toBe('45m');
    expect(weekendCountdown(-1)).toBe('0m');
  });
});
