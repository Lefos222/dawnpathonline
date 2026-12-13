/** Castle raids on the world map. The database function `dawn_raid` applies the same numbers; keep both in step. */
export const raidsPerDay = 3;
export const raidLootShare = 0.2;
export const raidShieldHours = 2;
/** A castle's permanent place on the endless map, in whole cells; the database hands these out in a growing spiral. */
export type RaidCell = { x: number; y: number };
export type RaidTarget = { id: string; name: string; level: number; class: string; gender: string; race: string; keep: number; defence: number; wood: number; stone: number; gold: number; shield: string | null; x: number; y: number; own: boolean };
export type RaidEntry = { id: string; attacker: string; defender: string; mine: boolean; won: boolean; wood: number; stone: number; gold: number; at: string };
/** `targets` holds only the castles in the part of the map that was asked for; `total` counts the whole realm. */
export type RaidState = { left: number; power: number; /** The hero's own strength before soldiers. */ base?: number; home: RaidCell; total: number; targets: RaidTarget[]; log: RaidEntry[] };
export type RaidOutcome = { won: boolean; attack: number; defence: number; wood: number; stone: number; gold: number; rival: string; fallen?: number; sent?: number };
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
/** The chance, in whole percent, that the warband beats the walls when luck swings each side by a tenth. */
export const raidChance = (power: number, defence: number) => {
  if (defence <= 0) return 100;
  const steps = 60; let wins = 0;
  for (let i = 0; i < steps; i++) for (let j = 0; j < steps; j++) if (power * (0.9 + 0.2 * (i + 0.5) / steps) > defence * (0.9 + 0.2 * (j + 0.5) / steps)) wins++;
  return Math.round(100 * wins / (steps * steps));
};
/** A raid is fought by the soldiers sent: each vampire adds 2% and each werewolf 1% to the hero's strength. No soldiers, no raid. */
export const raidWarband = (base: number, vampires: number, werewolves: number) => Math.floor(base * (1 + 0.02 * vampires + 0.01 * werewolves));
export const raidCanMarch = (vampires: number, werewolves: number) => vampires + werewolves >= 1;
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

/**
 * Regions of the endless map. The land is divided into square regions of `raidRegionSize` cells; each has a fixed
 * kind of land and a name worked out from its position alone, so every player sees the same realm and the map
 * never needs a list of regions. Regions are presentation only: `dawn_raid` pays the same in every land.
 */
export const raidRegionSize = 8;
export const raidBiomes = ['marsh', 'ash', 'thornwood', 'frost', 'bone', 'moor', 'blight', 'obsidian', 'bloodsea', 'crystal', 'gallows', 'ruins'] as const;
export type RaidBiome = typeof raidBiomes[number];
export type RaidRegion = { rx: number; ry: number; biome: RaidBiome; name: string; flipX: boolean; flipY: boolean; x: number; y: number; size: number };
const regionWords: Record<RaidBiome, { first: readonly string[]; last: readonly string[] }> = {
  marsh: { first: ['Weeping', 'Crimson', 'Drowned', 'Leech', 'Rotting', 'Scarlet', 'Sunken', 'Bleeding'], last: ['Marsh', 'Fen', 'Mire', 'Bog'] },
  ash: { first: ['Ashen', 'Cinder', 'Smouldering', 'Charred', 'Ember', 'Sulphur', 'Scorched', 'Burning'], last: ['Wastes', 'Fields', 'Scar', 'Reach'] },
  thornwood: { first: ['Black', 'Hanging', 'Whispering', 'Thorn', 'Gallows', 'Howling', 'Rootbound', 'Starless'], last: ['Wood', 'Thicket', 'Forest', 'Grove'] },
  frost: { first: ['Frostfang', 'Pale', 'Shivering', 'Hollow', 'Wintertomb', 'Glass', 'White', 'Silent'], last: ['Peaks', 'Glacier', 'Heights', 'Pass'] },
  bone: { first: ['Bone', 'Bleached', 'Skull', 'Marrow', 'Carrion', 'Vulture', 'Dust', 'Ribcage'], last: ['Barrens', 'Dunes', 'Desert', 'Flats'] },
  blight: { first: ['Festering', 'Spore', 'Pallid', 'Wormroot', 'Sickle', 'Mould', 'Plague', 'Blistered'], last: ['Blight', 'Hollows', 'Sump', 'Rot'] },
  obsidian: { first: ['Obsidian', 'Molten', 'Brimstone', 'Hellforge', 'Blackglass', 'Seething', 'Magma', 'Furnace'], last: ['Ridge', 'Cauldron', 'Rift', 'Crags'] },
  bloodsea: { first: ['Crimson', 'Wrecker’s', 'Drowning', 'Red Tide', 'Leviathan', 'Salt', 'Bleeding', 'Kraken'], last: ['Coast', 'Shoals', 'Sound', 'Shore'] },
  crystal: { first: ['Amethyst', 'Violet', 'Shardlit', 'Dreaming', 'Prism', 'Gloam', 'Singing', 'Twilight'], last: ['Spires', 'Shards', 'Expanse', 'Hollow'] },
  gallows: { first: ['Gallows', 'Impaler’s', 'Crow', 'Broken Spear', 'Red Banner', 'Slaughter', 'Carrion', 'Last Stand'], last: ['Field', 'Plain', 'Ground', 'March'] },
  ruins: { first: ['Fallen', 'Nameless', 'Sunken', 'Kingless', 'Shattered', 'Forgotten', 'Silent', 'Ivybound'], last: ['City', 'Ruins', 'Streets', 'Remains'] },
  moor: { first: ['Grave', 'Mourning', 'Widow\u2019s', 'Lantern', 'Crypt', 'Fogbound', 'Restless', 'Forsaken'], last: ['Moor', 'Downs', 'Heath', 'Barrows'] },
};
const regionMix = (a: number, b: number, seed: number) => {
  let h = Math.imul(a ^ seed, 0x9e3779b1) ^ Math.imul(b + seed, 0x85ebca6b);
  h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 13;
  return h >>> 0;
};
const half = raidRegionSize / 2;
/** The region at region coordinates (rx, ry); region (0, 0) is centred on the first castle of the realm. */
export const raidRegion = (rx: number, ry: number): RaidRegion => {
  const hash = regionMix(rx, ry, 0x51ed), biome = raidBiomes[hash % raidBiomes.length] ?? 'moor', words = regionWords[biome];
  const first = words.first[(hash >>> 8) % words.first.length] ?? '', last = words.last[(hash >>> 16) % words.last.length] ?? '';
  const size = raidRegionSize * raidCell;
  return { rx, ry, biome, name: `The ${first} ${last}`, flipX: (hash >>> 20 & 1) === 1, flipY: (hash >>> 21 & 1) === 1, x: (rx * raidRegionSize - half - 0.5) * raidCell, y: (ry * raidRegionSize - half - 0.5) * raidCell, size };
};
/** The region a castle's cell belongs to. */
export const raidRegionOf = (cell: RaidCell) => raidRegion(Math.floor((cell.x + half) / raidRegionSize), Math.floor((cell.y + half) / raidRegionSize));
/** Every region touching a window of cells. */
export const raidRegionsIn = (bounds: RaidBounds): RaidRegion[] => {
  const list: RaidRegion[] = [];
  for (let ry = Math.floor((bounds.y0 + half) / raidRegionSize); ry <= Math.floor((bounds.y1 + half) / raidRegionSize); ry++)
    for (let rx = Math.floor((bounds.x0 + half) / raidRegionSize); rx <= Math.floor((bounds.x1 + half) / raidRegionSize); rx++) list.push(raidRegion(rx, ry));
  return list;
};
