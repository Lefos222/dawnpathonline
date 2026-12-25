import { describe, expect, it } from 'vitest';
import { catacombNodeState, catacombPageOf, catacombStage, heroHealth } from '@/lib/catacomb-rules';
import { caravanGold, caravanLoadsReady, caravanXp } from '@/lib/castle-rules';
import { journeyArt, journeyFor } from '@/lib/path-art';
import { journeyClock, journeyProgress } from '@/components/game/quest-journey';

describe('the Catacombs path', () => {
  it('opens only the next enemy after each one is defeated', () => {
    expect(catacombNodeState(0, 0)).toBe('next');
    expect(catacombNodeState(1, 0)).toBe('locked');
    expect(catacombNodeState(0, 1)).toBe('beaten');
    expect(catacombNodeState(1, 1)).toBe('next');
    expect(catacombNodeState(2, 1)).toBe('locked');
  });
  it('makes every enemy stronger than the one before it', () => {
    // Every fifth enemy is a thick-skinned one, so health is compared between enemies of the same kind.
    for (let stage = 0; stage < 80; stage++) {
      expect(catacombStage(stage + 5).health).toBeGreaterThan(catacombStage(stage).health);
      expect(catacombStage(stage + 1).attack).toBeGreaterThan(catacombStage(stage).attack);
    }
  });
  it('matches the numbers the game applies', () => {
    expect(catacombStage(0)).toEqual({ enemyLevel: 1, monster: 0, depth: 1, health: 148, attack: 26, seconds: 60, xp: 20, gold: 100 });
    expect(catacombStage(3)).toMatchObject({ enemyLevel: 7, health: 645, attack: 218, seconds: 90, gold: Math.floor(40 + 60 * 7 ** 0.7) });
    expect(catacombStage(3, 'Human').gold).toBe(Math.floor((40 + 60 * 7 ** 0.7) * 1.08));
    expect(catacombStage(40)).toMatchObject({ monster: 4, depth: 2, seconds: 300 });
  });
  it('is a real challenge for a hero of the same level', () => {
    // A level 7 hero with 35 Vitality has 1,400 health; the fourth enemy takes a tenth of it per strike.
    expect(heroHealth(35, 7, 'Necromancer')).toBe(1400);
    expect(catacombStage(3).attack / heroHealth(35, 7, 'Necromancer')).toBeGreaterThan(0.1);
  });
  it('shows six enemies per page of the map', () => { expect(catacombPageOf(5)).toBe(0); expect(catacombPageOf(6)).toBe(1); });
});

describe('the Castle caravan', () => {
  it('takes 100 Wood and 100 Stone per load, at most 50 loads', () => {
    expect(caravanLoadsReady({ wood: 99, stone: 500 })).toBe(0);
    expect(caravanLoadsReady({ wood: 350, stone: 220 })).toBe(2);
    expect(caravanLoadsReady({ wood: 99999, stone: 99999 })).toBe(50);
  });
  it('pays 40 Gold and 8 Experience per load for each hero level', () => {
    expect(caravanGold(1, 3)).toBe(120); expect(caravanGold(7, 3)).toBe(Math.floor(40 * 7 ** 0.6 * 3));
    expect(caravanXp(7, 3)).toBe(168);
  });
});

describe('the quest travel screen', () => {
  it('has four paintings and keeps one per quest', () => {
    expect(new Set(journeyArt).size).toBe(4);
    expect(journeyFor('Ashes of the Chapel')).toBe(journeyFor('Ashes of the Chapel'));
    expect(journeyArt).toContain(journeyFor('Ashes of the Chapel'));
  });
  it('counts the remaining time down', () => {
    expect(journeyClock(125)).toBe('02:05');
    expect(journeyClock(3725)).toBe('1:02:05');
    expect(journeyProgress(30, 120)).toBe(0.75);
    expect(journeyProgress(0, 0)).toBe(1);
  });
});
