import { describe, expect, it } from 'vitest';
import { equipmentArt, gearImages, itemArt } from '../lib/game-assets';

describe('asset manifest compatibility for already-open game modules', () => {
  it('retains all six equipment artwork exports', () => {
    expect(equipmentArt).toEqual([
      gearImages['blade'], gearImages['staff'], gearImages['daggers'],
      gearImages['chest'], gearImages['amulet'], gearImages['potion'],
    ]);
    for (const image of equipmentArt) expect(image).toEqual(expect.any(String));
  });

  it('retains the stat-based artwork resolver', () => {
    expect(itemArt()).toBe(gearImages['blade']);
    for (const stat of ['mag', 'wis']) expect(itemArt(stat)).toBe(gearImages['staff']);
    for (const stat of ['agi', 'spd']) expect(itemArt(stat)).toBe(gearImages['daggers']);
    for (const stat of ['arm', 'vit']) expect(itemArt(stat)).toBe(gearImages['chest']);
    for (const stat of ['res', 'lck', 'lee']) expect(itemArt(stat)).toBe(gearImages['amulet']);
  });
});