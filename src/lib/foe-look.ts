import { monsters } from './game-assets';
import { nightMonsters } from './monsters-v3';
import { mapFindArt, soldierArt } from './castle-assets';
import { raidRegionOf, type RaidBiome } from './raid-rules';
import { foeAt, type MapFoe } from './foe-rules';
import { chapterBoss, chapterScene, titanArt } from './dawn-path-assets';
import { chapterOf, chapters, storyFoe, titanOf, titans, type FightState } from './rpg-rules';
const looks = [...monsters, ...nightMonsters];
/** Name and picture of whatever stands on a map site. */
export const foeLook = (foe: MapFoe) => looks[foe.look % looks.length] ?? looks[0];
export const foeTitle = (foe: MapFoe) => foe.kind === 'chest' ? 'Treasure Chest' : foe.kind === 'mine' ? 'Guarded Gold Mine' : foe.kind === 'camp' ? 'Bandit Camp' : foe.kind === 'lair' ? `Lair of ${foeLook(foe)?.name ?? 'the Beast'}` : foe.rank === 4 ? `Dread Lord ${foeLook(foe)?.name ?? ''}`.trim() : foeLook(foe)?.name ?? 'Enemy';
export const foeImage = (foe: MapFoe) => foe.kind === 'chest' ? mapFindArt.chest : foe.kind === 'mine' ? mapFindArt.mine : foe.kind === 'camp' ? soldierArt.knight : foe.kind === 'lair' ? mapFindArt.dread : foe.rank === 4 ? mapFindArt.dread : foeLook(foe)?.image;
const biomeScene: Record<RaidBiome, number> = { marsh: 1, ash: 6, thornwood: 3, frost: 4, bone: 5, moor: 0, blight: 1, obsidian: 8, bloodsea: 1, crystal: 4, gallows: 2, ruins: 7 };
/** Who the hero faces, and where, for a battle under way. */
export const fightScene = (fight: FightState): { name: string; image: string | undefined; ground: string | undefined; place: string } => {
  if (fight.kind === 'story') {
    const step = fight.step ?? 0, c = chapterOf(step), foe = storyFoe(step), chapter = chapters[c];
    return { name: foe.boss ? chapter?.boss ?? 'The Keeper' : looks[foe.monster]?.name ?? 'Enemy', image: foe.boss ? chapterBoss[c] : looks[foe.monster]?.image, ground: chapterScene[c], place: chapter?.name ?? 'The Dawn Path' };
  }
  if (fight.kind === 'titan') { const t = titanOf(fight.week ?? '2026-01-05'); return { name: titans[t]?.name ?? 'The Titan', image: titanArt[t], ground: chapterScene[8], place: 'Assault on the Titan' }; }
  const x = fight.x ?? 0, y = fight.y ?? 0, foe = foeAt(x, y), region = raidRegionOf({ x, y });
  return { name: foe ? foeTitle(foe) : 'Enemy', image: foe ? foe.kind === 'mine' ? soldierArt.gargoyle : foeImage(foe) : looks[0]?.image, ground: chapterScene[biomeScene[region.biome]], place: region.name };
};
