import forest from '@/assets/opening/forest.webp.asset.json';
import sanctuary from '@/assets/opening/sanctuary.webp.asset.json';
import hoodedFace from '@/assets/opening/hooded-face.webp.asset.json';
import bloodwarrior from '@/assets/opening/emblem-bloodwarrior.webp.asset.json';
import necromancer from '@/assets/opening/emblem-necromancer.webp.asset.json';
import plague from '@/assets/opening/emblem-plague.webp.asset.json';
import assassin from '@/assets/opening/emblem-assassin.webp.asset.json';
import mageknight from '@/assets/opening/emblem-mageknight.webp.asset.json';

/** Paintings for a new hero's opening: the dark forest, the road to the Sanctuary and the Hooded One's face. */
export const openingArt = { forest: forest.url, sanctuary: sanctuary.url, hooded: hoodedFace.url };

/** One painted medallion per class, shown on the class cards at character creation. */
export const classEmblems: Record<string, string> = {
  'Bloodwarrior': bloodwarrior.url,
  'Necromancer': necromancer.url,
  'Plague Bringer': plague.url,
  'Shadow Assassin': assassin.url,
  'MageKnight': mageknight.url,
};
