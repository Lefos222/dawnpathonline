/** Roaming enemies on the world map. The database function `dawn_foe` applies the same numbers; keep both in step. */
import { raidCell, type RaidBounds } from './raid-rules';
import type { GameItem } from './game-rules';
export const foesPerDay = 20;
export const foeRankNames = ['Prowler', 'Brute', 'Elite', 'Champion', 'Dread Lord'] as const;
const toughness = [0.8, 1, 1.2, 1.4, 1.7] as const, fierceness = [0.85, 1.05, 1.35, 1.65, 1.85] as const, bounty = [1, 1.6, 2.5, 4, 7] as const, drops = [0.08, 0.14, 0.22, 0.35, 0.5] as const;
export type FoeKind = 'foe' | 'chest' | 'mine' | 'camp' | 'lair';
export type FoeState = { left: number; /** The hero's attack and health, as the battle counts them. */ power: number; health?: number; slain: string[] };
export type FoeOutcome = { won: boolean; attack: number; defence: number; gold: number; wood: number; stone: number; rank: number; x: number; y: number; loot: GameItem | null; kind?: number; petals?: number };
export type MapFoe = { id: string; x: number; y: number; rank: number; look: number; px: number; py: number; kind: FoeKind };
/** An enemy's rank comes from where it stands, so the game and the map always agree on it. */
export const foeRank = (x: number, y: number) => { const h = ((x * 7 + y * 13) % 10 + 10) % 10; return h <= 4 ? 0 : h <= 7 ? 1 : h === 8 ? 2 : ((x + y) % 3 + 3) % 3 === 0 ? 4 : 3; };
/** Of every twelve sites one is a treasure chest, one a guarded gold mine, one a bandit camp and one a beast lair; the rest are roaming enemies. */
export const foeKind = (x: number, y: number): FoeKind => { const k = ((x * 11 + y * 17) % 12 + 12) % 12; return k === 0 ? 'chest' : k === 1 ? 'mine' : k === 2 ? 'camp' : k === 3 ? 'lair' : 'foe'; };
/** A chest opens without a fight; a mine is held by guards as strong as an Elite and pays six bounties and Stone. */
export const chestGold = (level: number) => Math.floor(40 * Math.max(1, level) ** 0.6);
export const chestPetalChance = 0.1;
export const chestDropChance = 0.5;
export const mineGold = (level: number) => Math.floor(108 * Math.max(1, level) ** 0.6);
export const mineStone = 20;
/** A bandit camp is held like a mine and pays four bounties and Wood; a beast lair holds a monster far above a Dread Lord and pays twelve bounties, Wood, Stone and a Petal. */
export const campGold = (level: number) => Math.floor(72 * Math.max(1, level) ** 0.6);
export const campWood = 20;
export const campDropChance = 0.15;
export const lairGold = (level: number) => Math.floor(216 * Math.max(1, level) ** 0.6);
export const lairResources = 20;
export const lairDropChance = 0.8;
/** A creature's health and attack before its kind's multiplier; both grow with the level the way a hero does. Mirrors `dawn_beast`. */
export const beastHealth = (level: number) => 70 + 38 * level + 4.6 * level * level;
export const beastAttack = (level: number) => 11 + 7 * level + 2.2 * level * level;
/** What a site's guardian brings to the battle. */
export const siteGuard = (foe: Pick<MapFoe, 'x' | 'y' | 'kind' | 'rank'>, level: number) => {
  const rank = foe.kind === 'mine' || foe.kind === 'camp' ? 2 : foe.kind === 'lair' ? 4 : foe.rank;
  const hp = foe.kind === 'lair' ? 2 : toughness[rank] ?? 1, atk = foe.kind === 'lair' ? 1.85 : fierceness[rank] ?? 1;
  return { health: Math.floor(beastHealth(level) * hp * (Math.abs(foe.x * 3 + foe.y * 5) % 5 === 0 ? 1.15 : 1)), attack: Math.floor(beastAttack(level) * atk) };
};
/** How the battle looks from here: how many rounds the hero can stand against how many the enemy can. */
export const battleOdds = (hero: { attack: number; health: number }, foe: { attack: number; health: number }): 'sure' | 'even' | 'hopeless' => {
  const edge = (hero.health / Math.max(1, foe.attack * 0.9)) / (foe.health / Math.max(1, hero.attack * 1.05));
  return edge > 1.7 ? 'sure' : edge > 0.85 ? 'even' : 'hopeless';
};
/** Experience for a won fight, by kind and rank. */
export const siteXp = (kind: FoeKind, level: number, rank: number) => level * (kind === 'chest' ? 0 : kind === 'mine' || kind === 'camp' ? 12 : kind === 'lair' ? 40 : [4, 6, 10, 16, 26][rank] ?? 4);
export const siteSpoils = (kind: FoeKind, level: number, rank: number) => kind === 'chest' ? { gold: chestGold(level), wood: 0, stone: 0, petals: 0 } : kind === 'mine' ? { gold: mineGold(level), wood: 0, stone: mineStone, petals: 0 } : kind === 'camp' ? { gold: campGold(level), wood: campWood, stone: 0, petals: 0 } : kind === 'lair' ? { gold: lairGold(level), wood: lairResources, stone: lairResources, petals: 1 } : { gold: foeGold(level, rank), wood: foeResources(rank), stone: foeResources(rank), petals: 0 };
export const foeGold = (level: number, rank: number) => Math.floor(18 * Math.max(1, level) ** 0.6 * (bounty[rank] ?? 1));
export const foeResources = (rank: number) => 4 + rank * 4;
export const foeDropChance = (rank: number) => drops[rank] ?? 0;
export const foeKey = (x: number, y: number) => `${x}:${y}`;
const mix = (a: number, b: number) => { let h = Math.imul(a ^ 0xf0e5, 0x9e3779b1) ^ Math.imul(b + 0xf0e5, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 13; return h >>> 0; };
/** Roughly every second gap between neighbouring castle sites holds something to fight or open; the land never runs out of them. */
export const foeAt = (x: number, y: number): MapFoe | null => {
  const hash = mix(x, y);
  if (hash % 2 !== 0) return null;
  // Halfway between two castle sites, and off the half-cell corners where landmarks stand.
  return { id: foeKey(x, y), x, y, rank: foeRank(x, y), kind: foeKind(x, y), look: hash >>> 8, px: (x + 0.5) * raidCell, py: (y + (((hash >>> 4) % 21) - 10) / 100) * raidCell };
};
/** Every enemy standing in a window of map cells. */
export const foesIn = (bounds: RaidBounds): MapFoe[] => {
  const list: MapFoe[] = [];
  for (let y = bounds.y0; y <= bounds.y1; y++) for (let x = bounds.x0; x <= bounds.x1; x++) { const foe = foeAt(x, y); if (foe) list.push(foe); }
  return list;
};
