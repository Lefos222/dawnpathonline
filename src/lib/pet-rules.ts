import { goldScale } from './game-rules';
import { weekendGold, weekendXp } from './weekend-rules';
import { petArt } from './pet-assets';

export const petDefinitions = [
  { key: 'ashwing', name: 'Ashwing', epithet: 'The Crimson Scout', unlock: 0, perk: '+4% Pet Trail Gold per bond', lore: 'A little creature of the belfry that can smell a coin purse through a coffin lid.' },
  { key: 'grave-hound', name: 'Grave Hound', epithet: 'The Faithful Shadow', unlock: 2, perk: '+4% Pet Trail Experience per bond', lore: 'It remembers every road its master walks, even the roads leading under the earth.' },
  { key: 'stone-gargoyle', name: 'Stone Gargoyle', epithet: 'The Patient Wing', unlock: 5, perk: '3% shorter Pet Trail journeys per bond, up to 60%', lore: 'A cathedral watcher who trades centuries of stillness for one worthy travelling companion.' },
  { key: 'bone-serpent', name: 'Bone Serpent', epithet: 'The Ossuary Coil', unlock: 9, perk: '+2.5% Pet Trail Gold and Experience per bond', lore: 'An ancient coil that hoards no treasure of its own, but knows where every treasure lies.' },
] as const;
export type PetKey = (typeof petDefinitions)[number]['key'];
export type PetCompanion = { key: PetKey; level: number; adoptedAt: string };
export const petMaxLevel = 50;
export const petAdventureBlood = 5;
export const petTrailNames = ['Whispering Crypt', 'Bone Orchard', 'Drowned Causeway', 'Hollow Chapel', 'Blood Moor', 'The Black Nave'] as const;

export const petByKey = (key: string | null | undefined) => petDefinitions.find(pet => pet.key === key);
export const petPortrait = (key: PetKey) => petArt[key];
export const petFeedCost = (heroLevel: number, petLevel: number) => Math.floor(goldScale(heroLevel) * (20 + petLevel * 8));
export const petGoldMultiplier = (key: string | null | undefined, level: number) => key === 'ashwing' ? 1 + level * 0.04 : key === 'bone-serpent' ? 1 + level * 0.025 : 1;
export const petXpMultiplier = (key: string | null | undefined, level: number) => key === 'grave-hound' ? 1 + level * 0.04 : key === 'bone-serpent' ? 1 + level * 0.025 : 1;
export const petAdventureGold = (heroLevel: number, stage: number, key: string | null | undefined, petLevel: number, now: number) => weekendGold(Math.floor(goldScale(heroLevel) * (25 + stage * 4) * petGoldMultiplier(key, petLevel)), now);
export const petAdventureXp = (heroLevel: number, stage: number, key: string | null | undefined, petLevel: number, now: number) => weekendXp(Math.floor(heroLevel * (12 + stage * 2) * petXpMultiplier(key, petLevel)), now);
export const petAdventureSeconds = (stage: number, key: string | null | undefined, petLevel: number) => {
  const base = Math.min(240, 60 + stage * 5);
  return key === 'stone-gargoyle' ? Math.max(45, Math.floor(base * (1 - Math.min(0.60, petLevel * 0.03)))) : base;
};
export const petTrailName = (stage: number) => petTrailNames[stage % petTrailNames.length] ?? petTrailNames[0];
