/** Roaming enemies on the world map. The database function `dawn_foe` applies the same numbers; keep both in step. */
import { raidCell, type RaidBounds } from './raid-rules';
import type { GameItem } from './game-rules';
export const foesPerDay = 20;
export const foeRankNames = ['Prowler', 'Brute', 'Elite', 'Champion'] as const;
const strength = [0.85, 1, 1.2, 1.45] as const, bounty = [1, 1.6, 2.5, 4] as const, drops = [0.08, 0.14, 0.22, 0.35] as const;
export type FoeState = { left: number; power: number; slain: string[] };
export type FoeOutcome = { won: boolean; attack: number; defence: number; gold: number; wood: number; stone: number; rank: number; x: number; y: number; loot: GameItem | null };
export type MapFoe = { id: string; x: number; y: number; rank: number; look: number; px: number; py: number };
/** An enemy's rank comes from where it stands, so the game and the map always agree on it. */
export const foeRank = (x: number, y: number) => { const h = ((x * 7 + y * 13) % 10 + 10) % 10; return h <= 4 ? 0 : h <= 7 ? 1 : h === 8 ? 2 : 3; };
/** Enemies grow with the hero's level only, so better gear and trained attributes are what tip the fight. */
export const foeStrength = (level: number, rank: number) => Math.floor((level * 26 + 130) * (strength[rank] ?? 1));
export const foeGold = (level: number, rank: number) => Math.floor(18 * Math.max(1, level) ** 0.6 * (bounty[rank] ?? 1));
export const foeResources = (rank: number) => 4 + rank * 4;
export const foeDropChance = (rank: number) => drops[rank] ?? 0;
export const foeKey = (x: number, y: number) => `${x}:${y}`;
const mix = (a: number, b: number) => { let h = Math.imul(a ^ 0xf0e5, 0x9e3779b1) ^ Math.imul(b + 0xf0e5, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 13; return h >>> 0; };
/** Roughly one gap in four between neighbouring castle sites holds an enemy; the land never runs out of them. */
export const foeAt = (x: number, y: number): MapFoe | null => {
  const hash = mix(x, y);
  if (hash % 4 !== 0) return null;
  // Halfway between two castle sites, and off the half-cell corners where landmarks stand.
  return { id: foeKey(x, y), x, y, rank: foeRank(x, y), look: hash >>> 8, px: (x + 0.5) * raidCell, py: (y + (((hash >>> 4) % 21) - 10) / 100) * raidCell };
};
/** Every enemy standing in a window of map cells. */
export const foesIn = (bounds: RaidBounds): MapFoe[] => {
  const list: MapFoe[] = [];
  for (let y = bounds.y0; y <= bounds.y1; y++) for (let x = bounds.x0; x <= bounds.x1; x++) { const foe = foeAt(x, y); if (foe) list.push(foe); }
  return list;
};
