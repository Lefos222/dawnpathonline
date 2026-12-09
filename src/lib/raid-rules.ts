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
/** A place on the painted world, in percent of the whole map. */
export type RaidSite = { x: number; y: number };
export type RaidLayout = { columns: number; rows: number; home: RaidSite; sites: RaidSite[] };
/** Fixed nudges keep a castle off the exact centre of its cell without moving between renders. */
const raidNudges: ReadonlyArray<readonly [number, number]> = [
  [0.16, -0.12], [-0.18, 0.08], [0.05, 0.2], [-0.1, -0.2], [0.2, 0.05], [-0.2, 0.16], [0.12, 0.18], [-0.05, -0.1],
];
/**
 * The world map is larger than the screen and scrolls. Every castle gets one cell of a grid that grows with the
 * realm, so any number of castles stands apart; your own castle holds the middle cell and the map opens on it.
 */
export const raidLayout = (castles: number): RaidLayout => {
  const count = Math.max(0, Math.floor(castles));
  if (count < 1) return { columns: 1, rows: 1, home: { x: 50, y: 50 }, sites: [] };
  const cells = count + 1;
  const columns = Math.max(3, Math.ceil(Math.sqrt(cells)));
  const rows = Math.ceil(cells / columns);
  const homeCol = Math.floor((columns - 1) / 2);
  const homeRow = Math.floor((rows - 1) / 2);
  const centre = (col: number, row: number): RaidSite => ({ x: ((col + 0.5) / columns) * 100, y: ((row + 0.5) / rows) * 100 });
  const sites: RaidSite[] = [];
  for (let row = 0; row < rows && sites.length < count; row++) for (let col = 0; col < columns && sites.length < count; col++) {
    if (col === homeCol && row === homeRow) continue;
    const [nudgeX, nudgeY] = raidNudges[(row * columns + col) % raidNudges.length]!;
    sites.push({ x: ((col + 0.5 + nudgeX) / columns) * 100, y: ((row + 0.5 + nudgeY) / rows) * 100 });
  }
  return { columns, rows, home: centre(homeCol, homeRow), sites };
};
