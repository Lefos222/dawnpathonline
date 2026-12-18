import { goldScale, xpRequired } from './game-rules';

/** The Grave Digger's graveyard. Every number here mirrors `dawn_grave` in the database; the browser only previews. */
export type GraveBuilding = 'heart' | 'well' | 'pit' | 'hut' | 'altar' | 'cell';
export type GraveState = {
  souls: number; buildings: Partial<Record<GraveBuilding, number>>;
  construction: null | { building: GraveBuilding; started: string; ends: string };
  soulsAt: string; goldAt: string; xpAt: string; digs: number; paidDigs: number; rites: number;
};
export type GraveGain = { souls: number; gold: number; xp: number; petals: number; rite?: number };

export const graveBuildings: GraveBuilding[] = ['heart', 'well', 'pit', 'hut', 'altar', 'cell'];
export const graveMaxLevel = 100;
export const graveFreeDigs = 5;
export const gravePaidDigs = 10;
export const graveDigPetals = 1;
export const graveHoursStored = 8;
export const graveHuntPetals = 3;
export const graveHuntsBought = 5;

export const graveDefinitions: Record<GraveBuilding, { name: string; text: string }> = {
  heart: { name: 'Crypt Heart', text: 'The beating heart of the graveyard. Nothing may be dug deeper than it, and it fattens every grave you open.' },
  well: { name: 'Soul Well', text: 'Draws restless Souls up from below, hour after hour.' },
  pit: { name: 'Bone Pit', text: 'The dead are buried with their purses. Gold gathers here over time.' },
  hut: { name: "Digger's Hut", text: 'Sharper shovels: every grave you dig yields more Souls.' },
  altar: { name: 'Ossuary Altar', text: 'Each level allows three more Rites, which raise every attribute for ever.' },
  cell: { name: 'Torment Cell', text: 'The damned teach what they know. Experience gathers here over time.' },
};

export const graveLevel = (state: GraveState | undefined, building: GraveBuilding) => state?.buildings[building] ?? 0;
/** Souls and Gold for raising a building to `next`. */
export const graveCost = (building: GraveBuilding, next: number, heroLevel: number) => ({
  souls: Math.floor((building === 'heart' ? 30 : 20) * next ** 1.6),
  gold: Math.floor(goldScale(heroLevel) * (building === 'heart' ? 60 : 40) * next),
});
export const graveBuildSeconds = (next: number) => Math.floor(1800 * next ** 1.25);
/** One Petal per half hour left, never fewer than two: the Castle's price. */
export const graveFinishPetals = (remainingSeconds: number) => Math.max(2, Math.ceil(remainingSeconds / 1800));
/** What a producing building makes each hour. */
export const graveRate = (building: GraveBuilding, level: number, heroLevel: number) =>
  building === 'well' ? 6 * level : building === 'pit' ? 8 * level * goldScale(heroLevel) : building === 'cell' ? 2 * level * heroLevel : 0;
/** What waits to be collected from one producer, capped at eight hours. */
export function gravePending(state: GraveState, building: 'well' | 'pit' | 'cell', heroLevel: number, now: number) {
  const level = graveLevel(state, building);
  if (level < 1) return 0;
  const since = Date.parse(building === 'well' ? state.soulsAt : building === 'pit' ? state.goldAt : state.xpAt);
  const hours = Math.min(graveHoursStored, Math.max(0, (now - since) / 3_600_000));
  return Math.floor(graveRate(building, level, heroLevel) * hours);
}
/** The least Souls a grave gives; luck can add up to half as many again. */
export const graveDigSouls = (hut: number) => 10 + 4 * hut;
export const graveDigGold = (heroLevel: number, heart: number) => Math.floor(goldScale(heroLevel) * (15 + 3 * heart));
export const graveRiteCost = (rites: number) => 60 + 30 * rites;
export const graveRiteLimit = (altar: number) => 3 * altar;
/** Why a building cannot be raised right now, or nothing when it can. */
export function graveBlocker(state: GraveState, building: GraveBuilding, heroLevel: number, gold: number) {
  const next = graveLevel(state, building) + 1;
  if (state.construction) return 'The diggers are already at work';
  if (next > graveMaxLevel) return 'It cannot go any deeper';
  if (building !== 'heart' && next > graveLevel(state, 'heart')) return 'Deepen the Crypt Heart first';
  const cost = graveCost(building, next, heroLevel);
  if (state.souls < cost.souls) return 'Not enough Souls';
  if (gold < cost.gold) return 'Not enough Gold';
  return '';
}
export const graveEffect = (building: GraveBuilding, level: number, heroLevel: number) =>
  building === 'heart' ? `Graves pay ${graveDigGold(heroLevel, level).toLocaleString()} Gold`
  : building === 'well' ? `${graveRate('well', level, heroLevel)} Souls an hour`
  : building === 'pit' ? `${Math.floor(graveRate('pit', level, heroLevel)).toLocaleString()} Gold an hour`
  : building === 'hut' ? `${graveDigSouls(level)}+ Souls a grave`
  : building === 'altar' ? `${graveRiteLimit(level)} Rites allowed`
  : `${graveRate('cell', level, heroLevel).toLocaleString()} Experience an hour`;
/** Share of the level already earned, for the player card's bar. */
export const xpShare = (xp: number, level: number) => Math.max(0, Math.min(1, xp / Math.max(1, xpRequired(level))));
