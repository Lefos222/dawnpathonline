/** Castle raids on the world map. The database function `dawn_raid` applies the same numbers; keep both in step. */
export const raidsPerDay = 3;
export const raidLootShare = 0.2;
export const raidShieldHours = 2;
export type RaidTarget = { id: string; name: string; level: number; class: string; gender: string; race: string; keep: number; defence: number; wood: number; stone: number; gold: number; shield: string | null };
export type RaidEntry = { id: string; attacker: string; defender: string; mine: boolean; won: boolean; wood: number; stone: number; gold: number; at: string };
export type RaidState = { left: number; power: number; targets: RaidTarget[]; log: RaidEntry[] };
export type RaidOutcome = { won: boolean; attack: number; defence: number; wood: number; stone: number; gold: number; rival: string };
/** A warband's strength before luck: twenty per level plus every attribute point. */
export const raidPower = (level: number, attributes: Record<string, number>) => level * 20 + Object.values(attributes).reduce((sum, value) => sum + value, 0);
/** Walls add 3% to the defender for every Keep level. */
export const raidDefence = (power: number, keepLevel: number) => Math.floor(power * (1 + 0.03 * keepLevel));
/** A won raid carries off a fifth of the stock, as far as the raider's Storehouse has room. */
export const raidLoot = (stock: number, room: number) => Math.min(Math.floor(stock * raidLootShare), Math.max(0, room));
/** The Gold bounty grows gently with the raider's level and with the height of the fallen Keep. */
export const raidGold = (heroLevel: number, keepLevel: number) => Math.floor(60 * Math.max(1, heroLevel) ** 0.6 * (1 + 0.05 * keepLevel));
/** Luck swings each side by a tenth, so only clear gaps are certain. */
export const raidOdds = (power: number, defence: number): 'sure' | 'even' | 'hopeless' => power * 0.9 > defence * 1.1 ? 'sure' : power * 1.1 <= defence * 0.9 ? 'hopeless' : 'even';
export const raidClock = (seconds: number) => { const s = Math.max(0, Math.ceil(seconds)); const h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`; };
/** Where rival castles stand on the painted map, in percent: wide painting first, upright painting second. */
export const raidSites: ReadonlyArray<{ wide: readonly [number, number]; tall: readonly [number, number] }> = [
  { wide: [21, 27], tall: [33, 22] }, { wide: [70, 28], tall: [75, 31] }, { wide: [16, 56], tall: [27, 58] }, { wide: [87, 52], tall: [77, 61] },
  { wide: [23, 83], tall: [30, 77] }, { wide: [61, 81], tall: [75, 80] }, { wide: [44, 17], tall: [70, 15] }, { wide: [79, 73], tall: [20, 39] },
];
export const raidHome = { wide: [48, 46], tall: [50, 46] } as const;
