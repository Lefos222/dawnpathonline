import { describe, expect, it } from 'vitest';
import { missionVariants, missionOffers, missionEpoch, missionRotationSeconds, missionVariety } from '@/lib/mission-variants';
import { classPrimaryStat, primaryStatFor } from '@/lib/game-rules';
import { classes, monsters } from '@/lib/game-assets';

describe('Innkeeper contract rotation', () => {
  it('keeps three contracts on the authoritative tier ids', () => {
    const offers = missionOffers(0, missionEpoch(Date.now()));
    expect(offers.map(offer => offer.id)).toEqual([1, 2, 3]);
    expect(offers.every(offer => offer.variant.name.length > 0)).toBe(true);
  });

  it('gives every contract its own enemy artwork', () => {
    for (let epoch = 0; epoch < 40; epoch++) {
      const offers = missionOffers(epoch, epoch * 3);
      const art = offers.map(offer => offer.variant.monster);
      expect(new Set(art).size).toBe(3);
    }
  });

  it('rotates the offers over time instead of repeating one board', () => {
    const first = missionOffers(4, 100).map(offer => offer.variant.name).join('|');
    const later = missionOffers(4, 101).map(offer => offer.variant.name).join('|');
    const shuffled = missionOffers(4, 100, 1).map(offer => offer.variant.name).join('|');
    expect(later).not.toBe(first);
    expect(shuffled).not.toBe(first);
  });

  it('publishes enough distinct contracts and uses real monster art', () => {
    for (const tier of [1, 2, 3]) {
      const pool = missionVariants[tier] ?? [];
      expect(pool.length).toBeGreaterThanOrEqual(6);
      expect(new Set(pool.map(entry => entry.name)).size).toBe(pool.length);
      expect(pool.every(entry => entry.monster >= 0 && entry.monster < monsters.length)).toBe(true);
    }
    expect(missionRotationSeconds).toBe(600);
  });
});

describe('endless contracts', () => {
  it('can write thousands of different contracts per tier', () => {
    expect(missionVariety(monsters.length)).toBeGreaterThan(5000);
    const seen = new Set<string>();
    for (let done = 0; done < 300; done++) for (const offer of missionOffers(done, 500 + done)) seen.add(offer.variant.name);
    expect(seen.size).toBeGreaterThan(800);
  });
  it('uses every enemy, including the newest, and names the game will keep', () => {
    const foes = new Set<number>();
    for (let done = 0; done < 400; done++) for (const offer of missionOffers(done, done * 7)) {
      foes.add(offer.variant.monster);
      expect(offer.variant.name).toMatch(/^[A-Za-z’ -]{3,60}$/);
      expect(offer.variant.monster).toBeLessThan(36);
    }
    expect(foes.size).toBe(monsters.length);
  });
});

describe('Class Blood Dust path', () => {
  it('gives every class exactly one primary stat', () => {
    for (const entry of classes) {
      expect(classPrimaryStat[entry.name]).toBeDefined();
      expect(primaryStatFor(entry.name)).toBe(classPrimaryStat[entry.name]);
    }
    expect(primaryStatFor('Bloodwarrior')).toBe('str');
    expect(primaryStatFor('Necromancer')).toBe('mag');
    expect(primaryStatFor('Plague Bringer')).toBe('wis');
    expect(primaryStatFor('Shadow Assassin')).toBe('agi');
  });
});
