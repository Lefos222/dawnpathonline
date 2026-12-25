/**
 * The Catacombs path. The database functions `dawn_catacomb` (start) and `dawn_combat`
 * (enemy strength) apply the same numbers; keep both in step.
 * Only the next enemy on the path can be fought, and its strength is fixed by its place
 * on the path — it does not follow the hero's level.
 */
import { beastAttack, beastHealth } from './foe-rules';
import { raceGoldMod, raceHealthMod } from './balance-rules';
export const catacombBlood = 10;
export const catacombPageSize = 6;
export const catacombMonsterCount = 36;
/** The road has no end (the database stops only at a far safety bound); every tenth stage also pays Petals the first time it falls. */
export const catacombStages = 100000;
export const catacombMilestonePetals = (stage: number) => (stage + 1) % 10 === 0 ? 5 : 0;
export const catacombStage = (stage: number, race = '') => {
  const enemyLevel = 1 + 2 * stage;
  return {
    enemyLevel,
    monster: stage % catacombMonsterCount,
    depth: Math.floor(stage / catacombMonsterCount) + 1,
    health: Math.floor(beastHealth(enemyLevel) * 1.15 * (stage % 5 === 0 ? 1.15 : 1)),
    attack: Math.floor(beastAttack(enemyLevel) * 1.3),
    seconds: Math.min(300, 60 + stage * 10),
    xp: Math.floor(20 * enemyLevel ** 1.4),
    gold: Math.floor((40 + 60 * enemyLevel ** 0.7) * raceGoldMod(race)),
  };
};
export type CatacombNodeState = 'beaten' | 'next' | 'locked';
export const catacombNodeState = (stage: number, progress: number): CatacombNodeState => stage < progress ? 'beaten' : stage === progress ? 'next' : 'locked';
export const catacombPageOf = (stage: number) => Math.floor(stage / catacombPageSize);
/** The hero's health as the battle counts it, before potions. */
export const heroHealth = (vitality: number, level: number, heroClass: string, race = '') => { const base = Math.floor(vitality * 5 * (level + 1) * (heroClass === 'Bloodwarrior' ? 1.05 : 1)); return Math.floor(base * raceHealthMod(race)); };
