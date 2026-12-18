import ashwing from '@/assets/pet-companions/ashwing.webp.asset.json';
import graveHound from '@/assets/pet-companions/grave-hound.webp.asset.json';
import stoneGargoyle from '@/assets/pet-companions/stone-gargoyle.webp.asset.json';
import boneSerpent from '@/assets/pet-companions/bone-serpent.webp.asset.json';

/** The four supplied companion paintings, kept independent from room scenery. */
export const petArt = {
  'ashwing': ashwing.url,
  'grave-hound': graveHound.url,
  'stone-gargoyle': stoneGargoyle.url,
  'bone-serpent': boneSerpent.url,
} as const;
