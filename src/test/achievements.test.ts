import { beforeEach, describe, expect, it } from 'vitest';
import { deedProgress, deeds, isDeedUnlocked, isTitleUnlocked, readWornTitle, unlockedDeeds, writeWornTitle } from '@/lib/achievements';
import type { Character } from '@/lib/game-rules';

const hero = (overrides: Partial<Character> = {}): Character => ({
  id: 'hero-1',
  name: 'Nyx',
  race: 'Human',
  class: 'Bloodwarrior',
  gender: 'Female',
  level: 1,
  xp: 0,
  gold: 100,
  bloodstones: 300,
  blood_energy: 100,
  attributes: {},
  bought: {},
  attribute_points: 0,
  activity: null,
  completed_missions: 0,
  inventory: [],
  mount: null,
  daily_streak: 0,
  daily_date: null,
  shop_sold: [],
  refill_count: 0,
  equipment: {},
  honor: 0,
  arena_ready_at: null,
  potion_inventory: {},
  potion_buffs: {},
  ...overrides,
});

describe('deeds', () => {
  it('keeps every deed id and title unique', () => {
    expect(new Set(deeds.map((deed) => deed.id)).size).toBe(deeds.length);
    expect(new Set(deeds.map((deed) => deed.title)).size).toBe(deeds.length);
  });

  it('leaves a fresh hero without any unlocked deed', () => {
    expect(unlockedDeeds(hero())).toHaveLength(0);
  });

  it('unlocks progress from real character state', () => {
    const veteran = hero({ level: 10, completed_missions: 10, honor: 50 });
    const unlocked = unlockedDeeds(veteran).map((deed) => deed.id);
    expect(unlocked).toContain('first-blood');
    expect(unlocked).toContain('road-warden');
    expect(unlocked).toContain('blooded');
    expect(unlocked).toContain('contender');
    expect(unlocked).not.toContain('champion');
  });

  it('clamps progress to the deed target', () => {
    const blooded = deeds.find((deed) => deed.id === 'blooded');
    if (!blooded) throw new Error('missing blooded deed');
    expect(deedProgress(blooded, hero({ level: 40 }))).toBe(blooded.target);
    expect(deedProgress(blooded, null)).toBe(0);
    expect(isDeedUnlocked(blooded, hero({ level: 9 }))).toBe(false);
    expect(isDeedUnlocked(blooded, hero({ level: 10 }))).toBe(true);
  });

  it('counts owned and equipped gear separately', () => {
    const item = { id: 'i1', name: 'Blade', rarity: 'Common', slot: 'Main Hand', level: 1, bonus: 2, equipped: true, sell: 10 };
    const armed = hero({ equipment: { 'Main Hand': item, Head: { ...item, id: 'i2', slot: 'Head' } } });
    expect(unlockedDeeds(armed).map((deed) => deed.id)).not.toContain('fully-armed');
    expect(isTitleUnlocked('the Armed', armed)).toBe(false);
    expect(isTitleUnlocked('Collector of Relics', armed)).toBe(false);
  });
});

describe('worn title', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists and clears the worn title', () => {
    expect(readWornTitle()).toBe('');
    writeWornTitle('Arena Champion');
    expect(readWornTitle()).toBe('Arena Champion');
    writeWornTitle('');
    expect(readWornTitle()).toBe('');
  });
});
