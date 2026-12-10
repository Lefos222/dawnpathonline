/** Castle raids on the world map. The database function `dawn_raid` applies the same numbers; keep both in step. */
export const raidsPerDay = 3;
export const raidLootShare = 0.2;
export const raidShieldHours = 2;
/** A castle's permanent place on the endless map, in whole cells; the database hands these out in a growing spiral. */
export type RaidCell = { x: number; y: number };
export type RaidTarget = { id: string; name: string; level: number; class: string; gender: string; race: string; keep: number; defence: number; wood: number; stone: number; gold: number; shield: string | null; x: number; y: number; own: boolean };
export type RaidEntry = { id: string; attacker: string; defender: string; mine: boolean; won: boolean; wood: number; stone: number; gold: number; at: string };
/** `targets` holds only the castles in the part of the map that was asked for; `total` counts the whole realm. */
export type RaidState = { left: number; power: number; home: RaidCell; total: number; targets: RaidTarget[]; log: RaidEntry[] };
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
/**
 * The endless world map. Castles stand on an unbounded grid of cells; the screen is a window on it that the
 * player drags and zooms. `x`/`y` are the screen position of the map's origin in pixels, `z` is the zoom.
 */
export type RaidView = { x: number; y: number; z: number };
export type RaidBounds = { x0: number; y0: number; x1: number; y1: number };
/** Map pixels per cell at zoom 1. */
export const raidCell = 230;
export const raidZoomMin = 0.16;
export const raidZoomMax = 1.6;
/** Below this zoom the name tags are hidden so thousands of castles stay readable. */
export const raidFarZoom = 0.45;
/** The game sends at most this many castles for one window of the map, nearest its centre first. */
export const raidWindowLimit = 800;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const raidClampZoom = (zoom: number) => clamp(zoom, raidZoomMin, raidZoomMax);
/** Wheel zoom scales with how far the wheel moved, so one trackpad flick cannot slam to the limit. */
export const raidWheelZoom = (zoom: number, deltaPixels: number) => raidClampZoom(zoom * Math.exp(-deltaPixels * 0.0015));
/** Zooms while the map point under (px, py) stays under it. */
export const raidZoomAt = (view: RaidView, zoom: number, px: number, py: number): RaidView => {
  const z = raidClampZoom(zoom), k = z / view.z;
  return { x: px - (px - view.x) * k, y: py - (py - view.y) * k, z };
};
/** Where a cell's castle stands in map pixels: the cell centre, nudged by a fixed amount so the land is not a chessboard. */
export const raidSite = (cell: RaidCell): { x: number; y: number } => {
  const hash = Math.abs(Math.imul(cell.x * 73856093 ^ cell.y * 19349663, 2654435761));
  return { x: (cell.x + ((hash % 41) - 20) / 100) * raidCell, y: (cell.y + (((hash >> 8) % 41) - 20) / 100) * raidCell };
};
/** The view that puts a cell's castle in the middle of a screen of the given size. */
export const raidCentreOn = (cell: RaidCell, zoom: number, width: number, height: number): RaidView => {
  const z = raidClampZoom(zoom), site = raidSite(cell);
  return { x: width / 2 - site.x * z, y: height / 2 - site.y * z, z };
};
/** The cells a screen shows, widened by `pad` screens on every side. */
export const raidBounds = (view: RaidView, width: number, height: number, pad = 0): RaidBounds => ({
  x0: Math.floor((-view.x - width * pad) / view.z / raidCell - 0.5), y0: Math.floor((-view.y - height * pad) / view.z / raidCell - 0.5),
  x1: Math.ceil((width * (1 + pad) - view.x) / view.z / raidCell + 0.5), y1: Math.ceil((height * (1 + pad) - view.y) / view.z / raidCell + 0.5),
});
export const raidWithin = (inner: RaidBounds, outer: RaidBounds) => inner.x0 >= outer.x0 && inner.y0 >= outer.y0 && inner.x1 <= outer.x1 && inner.y1 <= outer.y1;
