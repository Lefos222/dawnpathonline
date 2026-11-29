import { describe, expect, it } from 'vitest';
import { validName, xpRequired, attributeCost, instantCost, regenerateEnergy, missionDefinitions, statDefinitions, classPrimaryStats } from '@/lib/game-rules';
describe('DAWN PATH rules', () => {
  it('offers exactly twelve independently trainable stats to every class',()=>{expect(statDefinitions.length).toBe(12);expect(new Set(statDefinitions.map(s=>s.key)).size).toBe(12);for(const keys of Object.values(classPrimaryStats))for(const k of keys)expect(statDefinitions.some(s=>s.key===k)).toBe(true);});
  it('continues increasing XP requirements beyond the old level cap',()=>{expect(xpRequired(151)).toBeGreaterThan(xpRequired(150));expect(xpRequired(1000)).toBe(Math.floor(100*1000**1.35));});
  it('accepts only alphanumeric names of 3–16 characters', () => { expect(validName('Nyx')).toBe(true); expect(validName('Ab')).toBe(false); expect(validName('a'.repeat(17))).toBe(false); expect(validName('Dark Lady')).toBe(false); });
  it('requires floor(100 × level^1.35) XP', () => { expect(xpRequired(1)).toBe(100); expect(xpRequired(10)).toBe(Math.floor(100 * 10 ** 1.35)); });
  it('prices each purchased attribute independently', () => { expect(attributeCost(0)).toBe(5); expect(attributeCost(1)).toBe(7); });
  it('regenerates one energy per five minutes and stops at 100', () => { expect(regenerateEnergy(90,299)).toBe(90); expect(regenerateEnergy(90,300)).toBe(91); expect(regenerateEnergy(99,600)).toBe(100); });
  it('rounds instant completion up per remaining five minutes', () => { expect(instantCost(301)).toBe(2); expect(instantCost(300)).toBe(1); expect(instantCost(0)).toBe(0); });
  it('uses the prescribed mission durations and energy', () => { expect(missionDefinitions.map(m => [m.minutes,m.energy])).toEqual([[5,5],[10,10],[15,15]]); });
});