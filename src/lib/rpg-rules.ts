/** The Dawn Path, talents, Blood Oaths and turn-by-turn battles. The database functions `dawn_fight`, `dawn_smith` and `dawn_oath` decide every outcome; the numbers here only describe them. */
import type { GameItem } from './game-rules';
import { beastAttack, beastHealth } from './foe-rules';

export type FightMove = 'strike' | 'power' | 'guard' | 'draught' | 'auto' | 'flee';
export type Fighter = { hp: number; max: number; atk: number; level: number; cd?: number; poison?: number; draughts?: number; stagger?: boolean; ward?: boolean };
export type FightTurn = { actor: string; ability: string; damage: number; heal?: number; playerHp: number; enemyHp: number; round: number };
export type FightSpoils = { gold?: number; xp?: number; wood?: number; stone?: number; petals?: number; hearts?: number; iron?: number; wounds?: number; loot?: GameItem | null; gem?: { kind: string; level: number } | null };
export type FightState = { kind: 'foe' | 'story' | 'titan'; week?: string; last?: number; x?: number; y?: number; site?: number; rank?: number; step?: number; boss?: boolean; r: number; h: Fighter; f: Fighter; log: FightTurn[]; intent?: 'attack' | 'heavy' | 'guard'; done?: boolean; won?: boolean; fled?: boolean; spoils?: FightSpoils };
/** The class power is ready every third round. */
export const powerWait = (hero: Fighter) => Math.max(0, (hero.cd ?? 0) - 1);
export const intentText = { attack: 'It circles, ready to strike.', heavy: 'It draws back for a Heavy Blow — guard now!', guard: 'It raises its guard; ordinary blows will glance off.' } as const;

export const stepsPerChapter = 6;
export const chapterOf = (step: number) => Math.floor(step / stepsPerChapter) % 10;
/** Every ten chapters the night falls again, deeper; the Path has no last page. */
export const nightfallOf = (step: number) => Math.floor(step / (stepsPerChapter * 10)) + 1;
export const storyFoe = (step: number) => {
  const boss = step % stepsPerChapter === stepsPerChapter - 1, level = 1 + Math.floor(step * 1.6);
  return { boss, level, monster: (chapterOf(step) * 5 + step % stepsPerChapter) % 36, health: Math.floor(beastHealth(level) * (boss ? 1.5 : 0.95) * ((boss ? Math.floor(step / stepsPerChapter) : step) % 5 === 0 ? 1.15 : 1)), attack: Math.floor(beastAttack(level) * (boss ? 1.12 : 0.95)), gold: Math.floor((50 + 70 * level ** 0.7) * (boss ? 2.5 : 1)), xp: Math.floor(18 * level ** 1.4 * (boss ? 1.8 : 1)), petals: boss ? 8 : 0 };
};
export type Chapter = { name: string; boss: string; tale: string; taunt: string; ending: string };
export const chapters: readonly Chapter[] = [
  { name: 'The Weeping Graves', boss: 'Sexton Morrow', tale: 'No sun has risen for a hundred years. The Hooded One says the dawn was not lost but broken: ten shards, ten keepers. The first digs graves for people who are still breathing. One of them bears your name.', taunt: 'I dug yours deep, child. Lie down and be counted.', ending: 'Morrow’s lantern shatters. Among the freed souls burns a splinter of gold: the first shard of dawn. It is warm. You had forgotten warmth.' },
  { name: 'The Drowned Chapel', boss: 'The Mire Matron', tale: 'The shard pulls you towards the marsh, where a chapel sank with its whole congregation still singing. They sing yet. Something large sings the lowest part.', taunt: 'Come, little ember. Everything warm sinks in the end.', ending: 'The water goes quiet for the first time in a century. The second shard floats up, wrapped in reeds like a cradled thing.' },
  { name: 'The Silver Pyres', boss: 'Inquisitor Halden', tale: 'The Inquisition swears it burns heretics to bring back the sun. Its fires have eaten nine villages and lit nothing. Halden keeps a shard in his breastplate and calls it faith.', taunt: 'I have burned saints for less than your shadow.', ending: 'Behind the mask there is no face, only light worn thin. “I only wanted to see it rise,” he says, and gives you the third shard himself.' },
  { name: 'The Red Forest', boss: 'The Antler King', tale: 'The trees here drink. The hunters of the old kingdom became its roots, and their king still keeps the hunt, with one rule: whoever enters is the stag.', taunt: 'Run. It is better when they run.', ending: 'The horns fall and the forest lets out its breath. Under the roots lies the fourth shard, and a letter in the Hooded One’s hand, a hundred years old.' },
  { name: 'The Frozen Abbey', boss: 'Saint Varga', tale: 'The letter names you. It says you walked this road before. Only Saint Varga, frozen mid-prayer since the last sunset, remembers how that journey ended.', taunt: 'You stood here once, and wept. Will you weep again?', ending: '“You broke it,” Varga whispers as the ice leaves her. “The dawn. You broke it with your own hands.” The fifth shard cuts your palm.' },
  { name: 'The Bone Desert', boss: 'The Bone Colossus', tale: 'Every army that marched to mend the sky lies in this desert. Their bones have grown tired of lying apart.', taunt: 'WE. ARE. ALL. WHO. FAILED. YOU.', ending: 'When it falls, ten thousand voices say the same word: again. You take the sixth shard from the furnace of its heart.' },
  { name: 'The Ashen Ball', boss: 'The Ashen Duchess', tale: 'The Duchess has danced through the same burning evening for a century. Her guest list carries one name that never arrived. She has kept a dance for you.', taunt: 'You are late, my love. Everyone has already burned.', ending: 'She remembers you mortal. “You broke the sun to save me from it,” she says, and is ash before you can answer. The seventh shard was her ring.' },
  { name: 'The Silent Opera', boss: 'The Choirmaster', tale: 'A piece was written to call the sun home. The Choirmaster stitched shut every mouth that could sing it, his own first. His hands still know the tune.', taunt: '…', ending: 'One stitch gives, then all of them. For three notes the sky turns grey instead of black. The eighth shard rings like a bell.' },
  { name: 'The Titan’s Throne', boss: 'The Titan’s Shadow', tale: 'Each season the realm crowns a Titan. None of them ever asked whose throne it is. It has been keeping count.', taunt: 'I wore every crown you dream of. Kneel among them.', ending: 'The shadow kneels. “Nine,” it says, handing you the shard. “You always reach nine.” Beyond the throne, a gate stands open.' },
  { name: 'The Broken Gate', boss: 'The Last Dawn', tale: 'The tenth shard is not kept by a monster. It is the dawn itself, blindfolded, wings burnt, waiting where you left it. Behind you the Hooded One lowers his hood. He has your face.', taunt: 'Every time you mend me, you break me again. Prove me wrong.', ending: 'For one breath the sun rises, and everyone you ever turned begins to burn. You know now why you broke it. The light falls into ten pieces, and somewhere in the graves a lantern is lit. The Path begins again, darker.' },
];

/** Points come from levels, chapter bosses and kept oaths. */
export const talentPoints = (hero: { level: number; story_step?: number; oath_total?: number; talents?: Record<string, number> }) => {
  const total = Math.floor(hero.level / 2) + Math.floor((hero.story_step ?? 0) / stepsPerChapter) + Math.floor((hero.oath_total ?? 0) / 20);
  return { total, left: Math.max(0, total - Object.values(hero.talents ?? {}).reduce((sum, rank) => sum + rank, 0)) };
};
export const talentResetPetals = 5;
export const talentPaths = [
  { name: 'Path of Wrath', talents: [{ key: 'fury', name: 'Fury', step: 2, max: 0, effect: 'damage' }, { key: 'edge', name: 'Killing Edge', step: 1, max: 15, effect: 'critical chance' }, { key: 'might', name: 'Dark Might', step: 4, max: 0, effect: 'class power damage' }] },
  { name: 'Path of Blood', talents: [{ key: 'blood', name: 'Thick Blood', step: 2, max: 0, effect: 'health' }, { key: 'stone', name: 'Gargoyle Skin', step: 1, max: 20, effect: 'less damage taken' }, { key: 'heart', name: 'Deep Draught', step: 5, max: 10, effect: 'healing from the Blood Draught' }] },
  { name: 'Path of Fortune', talents: [{ key: 'greed', name: 'Greed', step: 2, max: 0, effect: 'Gold from fights' }, { key: 'lore', name: 'Forbidden Lore', step: 2, max: 0, effect: 'Experience from fights' }, { key: 'luck', name: 'Scavenger’s Eye', step: 1, max: 15, effect: 'chance of finding equipment' }] },
] as const;

export type OathReward = { gold: number; xp: number; petals: number; hearts: number; iron: number; loot?: GameItem | null };
export type Oath = { scope: 'day' | 'week'; key: string; goal: number; have: number; claimed: boolean };
export type OathState = { list: Oath[]; day: boolean; week: boolean; total: number; dayEnds: string; weekEnds: string };
export const oathText: Record<string, { name: string; task: string; go: string }> = {
  contracts: { name: 'The Innkeeper’s Due', task: 'Finish contracts or Catacomb fights', go: 'The Inn' },
  hunts: { name: 'Clear the Moors', task: 'Win hunts or open chests on the World Map', go: 'The Castle' },
  training: { name: 'Sharpen Yourself', task: 'Train attributes with Gold', go: 'Inventory' },
  fate: { name: 'Tempt Fate', task: 'Spin the Wheel of Fate', go: 'Wheel of Fate' },
  path: { name: 'Walk the Path', task: 'Fight battles on the Dawn Path', go: 'The Dawn Path' },
  depths: { name: 'Descend', task: 'Enter a Catacomb fight', go: 'Abyssal Catacombs' },
  potion: { name: 'Something Bitter', task: 'Buy a potion', go: 'The Alchemist' },
  market: { name: 'Fresh Steel', task: 'Buy a piece of equipment', go: 'The Armory' },
  salvage: { name: 'Feed the Anvil', task: 'Break spare gear at the Gemwright’s Anvil', go: 'The Gemwright' },
};
export const oathGold = (scope: 'day' | 'week', level: number) => Math.floor(Math.max(1, level) ** 0.6 * (scope === 'day' ? 50 : 300));
export const oathXp = (scope: 'day' | 'week', level: number) => scope === 'day' ? level * 14 + 6 : level * 70 + 30;
export const oathChest = { day: { petals: 3, hearts: 4, iron: 2 }, week: { petals: 12, hearts: 12, iron: 10 } } as const;
export const oathCountdown = (until: string, now: number) => { const m = Math.max(0, Math.floor((Date.parse(until) - now) / 60000)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };

/** The weekly Blood Titan. Wounds are damage weighed against a creature of the hero's own level (100 = one such creature), so every hero counts alike. Mirrors `dawn_titan`. */
export const titans = [
  { name: 'Vorgath the Crimson Titan', tale: 'He was the first to wear the crown, and the last to let go of it.' },
  { name: 'The Mother of Moths', tale: 'She followed the last light out of the sky and has been hungry since.' },
  { name: 'The Drowned Leviathan', tale: 'Every ship the realm ever lost still creaks behind its teeth.' },
  { name: 'The Ashen Clockwork King', tale: 'Built to rule for ever. Nobody thought to build a way to stop him.' },
] as const;
export const titanAssaults = 3;
export const titanRounds = 10;
export const titanChests = [
  { wounds: 300, petals: 3, hearts: 0, iron: 3 }, { wounds: 1000, petals: 6, hearts: 4, iron: 6 }, { wounds: 2000, petals: 10, hearts: 8, iron: 10 }, { wounds: 3500, petals: 15, hearts: 12, iron: 15, epic: true },
] as const;
export const titanRealmChest = { petals: 10, hearts: 5, iron: 5 } as const;
export type TitanState = { index: number; ends: string; left: number; wounds: number; best: number; claimed: number[]; realm: number; goal: number; board: { name: string; class: string; gender: string; level: number; wounds: number; mine: boolean }[] };
/** Which Titan stands this week; weeks begin on Monday and are named by that date. */
export const titanOf = (week: string) => (((Math.round((Date.parse(week) - Date.parse('2026-01-05')) / 604800000)) % 4) + 4) % 4;
