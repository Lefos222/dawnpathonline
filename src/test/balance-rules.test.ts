import { describe, expect, it } from 'vitest';
import {
  raceBalance, raceMod, raceGoldMod, raceHealthMod,
  classMainAttribute, classCounter, counterCap, counterReduction, classPathLabel,
} from '@/lib/balance-rules';
import { missionGold } from '@/lib/game-rules';
import { heroHealth, catacombStage } from '@/lib/catacomb-rules';
import { races, classes } from '@/lib/game-assets';

describe('Race balance', () => {
  it('gives every bloodline a real strength and a real trade-off', () => {
    for (const race of races) {
      expect(race.passive.length).toBeGreaterThan(0);
      expect(race.weakness.length).toBeGreaterThan(0);
    }
    // The creation copy is the balance table itself, never a hand-typed copy.
    expect(races.map(race => race.passive)).toEqual(Object.values(raceBalance).map(entry => entry.passive));
    expect(races.map(race => race.weakness)).toEqual(Object.values(raceBalance).map(entry => entry.weakness));
  });

  it('trades every bonus against a matching penalty', () => {
    expect(raceBalance.Human.gold).toBeGreaterThan(1);
    expect(raceBalance.Human.health).toBeGreaterThan(1);
    expect(raceBalance.Human.crit).toBeLessThan(2);
    expect(raceBalance.Elf.dodge).toBeGreaterThan(0);
    expect(raceBalance.Elf.health).toBeLessThan(1);
    expect(raceBalance.Spirit.resist).toBeGreaterThan(0);
    expect(raceBalance.Spirit.damage).toBeLessThan(1);
    expect(raceBalance.Vampire.crit).toBeGreaterThan(2);
    expect(raceBalance.Vampire.lifesteal).toBeGreaterThan(0);
    expect(raceBalance.Vampire.taken).toBeGreaterThan(1);
  });

  it('applies the Gold and health multipliers everywhere the game previews them', () => {
    expect(missionGold(30, 10, 'Human')).toBe(Math.floor((20 + Math.floor(10 ** 0.6 * 30)) * 1.08));
    expect(missionGold(30, 10, 'Elf')).toBe(20 + Math.floor(10 ** 0.6 * 30));
    expect(raceGoldMod('Vampire')).toBe(1);
    expect(catacombStage(5, 'Human').gold).toBe(Math.floor((40 + 60 * 11 ** 0.7) * 1.08));
    expect(heroHealth(10, 1, 'Necromancer', 'Human')).toBe(Math.floor(50 * 2 * 1.06));
    expect(heroHealth(10, 1, 'Necromancer', 'Elf')).toBe(Math.floor(50 * 2 * 0.94));
    expect(heroHealth(10, 1, 'Necromancer', 'Spirit')).toBe(100);
    expect(raceHealthMod('unknown')).toBe(1);
    expect(raceMod('unknown').gold).toBe(1);
  });
});

describe('Class main attributes and defensive counters', () => {
  it('gives each class its own main attribute', () => {
    const attributes = Object.values(classMainAttribute).map(entry => entry.key);
    expect(new Set(attributes).size).toBe(4);
    expect(classMainAttribute['MageKnight'].name).toBe('Strength & Intelligence');
    for (const entry of classes) expect(classPathLabel(entry.name)).toContain(entry.attribute);
  });

  it('forms one clean counter cycle across the four classes', () => {
    const countered = Object.values(classCounter).map(entry => entry.counters);
    expect(new Set(countered).size).toBe(4);
    for (const entry of classes.filter(each => each.name !== 'MageKnight')) expect(countered as string[]).toContain(entry.name);
    expect(counterReduction('MageKnight', 'Bloodwarrior')).toBe(0);
  });

  it('reduces only the main-attribute attacks of the class it counters, never above 10%', () => {
    for (const entry of classes.filter(each => each.name !== 'MageKnight')) {
      const counter = classCounter[entry.name as keyof typeof classCounter];
      expect(counterReduction(entry.name, counter.counters)).toBe(counter.reduction);
      expect(counterReduction(entry.name, counter.counters)).toBeLessThanOrEqual(counterCap);
      expect(counterCap).toBe(0.1);
      for (const other of classes) {
        if (other.name !== counter.counters) expect(counterReduction(entry.name, other.name)).toBe(0);
      }
    }
    expect(counterReduction('Nobody', 'Bloodwarrior')).toBe(0);
  });
});

import { classKit, classTalent } from '@/lib/balance-rules';
describe('class powers', () => {
  it('gives every class its own signature power and talent', () => {
    const kits = Object.values(classKit);
    expect(kits).toHaveLength(5);
    expect(new Set(kits.map(kit => kit.ability)).size).toBe(5);
    expect(new Set(kits.map(kit => kit.talent)).size).toBe(5);
    expect(classKit['MageKnight'].abilityText).toContain('25%');
    expect(classKit['MageKnight'].talentText).toContain('12%');
  });
  it('states the talent numbers the game applies', () => {
    expect(classTalent.bloodRage).toBe(1.15);
    expect(classTalent.boneWard).toBe(0.5);
    expect(classTalent.miasma).toBe(0.92);
    expect(classKit['Bloodwarrior'].talentText).toContain('15%');
    expect(classKit['Necromancer'].talentText).toContain('50%');
    expect(classKit['Plague Bringer'].talentText).toContain('8%');
  });
});
