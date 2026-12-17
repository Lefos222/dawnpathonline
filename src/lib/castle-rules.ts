/** Castle mode rules. The database function `dawn_castle` applies the same numbers; keep both in step. */
export const castleBuildings = ['keep', 'lumber', 'quarry', 'store', 'vault', 'academy', 'quarters', 'farm', 'trader', 'walls', 'barracks'] as const;
export type CastleBuilding = (typeof castleBuildings)[number];
export type CastleState = {
  map_x?: number; map_y?: number;
  wood: number; stone: number; buildings: Partial<Record<CastleBuilding, number>>;
  wood_at: string; stone_at: string; gold_at: string; xp_at: string;
  construction: null | { building: CastleBuilding; level: number; started: string; ends: string };
  /** Set after the castle is sacked: no one can raid it again until this time. */
  shield_until?: string | null;
  /** Soldiers quartered in the castle; they ride out with every raid and stand on the walls when it is attacked. */
  army?: { vampire?: number; werewolf?: number; ghoul?: number; banshee?: number; gargoyle?: number; knight?: number };
};
export type CastleGain = { kind: 'wood' | 'stone' | 'gold' | 'xp'; amount: number };
export const castleMaxLevel = 100;
export const castleBufferHours = 8;
export const castleDefinitions: Record<CastleBuilding, { name: string; blurb: string; wood: number; stone: number; gold: number }> = {
  keep: { name: 'The Keep', blurb: 'The heart of your castle. No other building may rise above it.', wood: 40, stone: 50, gold: 100 },
  lumber: { name: 'Lumber Camp', blurb: 'Thralls fell the dead forest and stack Wood through the night.', wood: 10, stone: 25, gold: 40 },
  quarry: { name: 'Stone Quarry', blurb: 'Cuts Stone from the grey cliffs, block by block.', wood: 25, stone: 10, gold: 40 },
  store: { name: 'Storehouse', blurb: 'Holds more Wood and Stone before your stock overflows.', wood: 30, stone: 30, gold: 50 },
  vault: { name: 'Tithe Vault', blurb: 'Collects Gold tithes from the villages below.', wood: 45, stone: 45, gold: 0 },
  academy: { name: 'Scriptorium', blurb: 'Scribes distil forbidden lore into Experience.', wood: 50, stone: 40, gold: 80 },
  quarters: { name: 'Thrall Quarters', blurb: 'More hands on the scaffolds: every level builds 5% faster.', wood: 35, stone: 35, gold: 60 },
  farm: { name: 'Blood Farm', blurb: 'Pumpkins, cattle and worse. Every level feeds three more soldiers.', wood: 30, stone: 15, gold: 40 },
  trader: { name: 'The Trader', blurb: 'A hooded merchant swaps Wood for Stone, Stone for Wood, and sells both for Gold.', wood: 40, stone: 40, gold: 120 },
  walls: { name: 'Castle Walls', blurb: 'Thicker stone and taller towers: every level adds 5% to your defence against raids.', wood: 20, stone: 60, gold: 80 },
  barracks: { name: 'Barracks', blurb: 'Recruit vampires, werewolves, ghouls, banshees, gargoyles and death knights here. Every level houses two more.', wood: 45, stone: 45, gold: 100 },
};
export const castleLevel = (castle: CastleState | null | undefined, building: CastleBuilding) => castle?.buildings[building] ?? 0;
export const castleCost = (building: CastleBuilding, nextLevel: number) => {
  const d = castleDefinitions[building];
  return { wood: Math.floor(d.wood * nextLevel ** 1.6), stone: Math.floor(d.stone * nextLevel ** 1.6), gold: Math.floor(d.gold * nextLevel ** 1.5) };
};
export const castleBuildSeconds = (nextLevel: number, quartersLevel: number) => Math.floor(3600 * nextLevel ** 1.5 * (1 - Math.min(0.5, 0.05 * quartersLevel)));
export const castleStorageCap = (storeLevel: number) => 300 + 400 * storeLevel;
export const castleFinishPetals = (remainingSeconds: number) => Math.max(2, Math.ceil(remainingSeconds / 1800));
export const castleProducers = ['lumber', 'quarry', 'vault', 'academy'] as const;
export type CastleProducer = (typeof castleProducers)[number];
export const isProducer = (building: CastleBuilding): building is CastleProducer => (castleProducers as readonly string[]).includes(building);
export const producerYield: Record<CastleProducer, CastleGain['kind']> = { lumber: 'wood', quarry: 'stone', vault: 'gold', academy: 'xp' };
/** Hourly output of a producing building. Gold and Experience also scale with the hero's level. */
export const castleRate = (building: CastleProducer, level: number, heroLevel: number) =>
  building === 'lumber' || building === 'quarry' ? 30 * level : building === 'vault' ? 10 * level * Math.max(1, heroLevel) ** 0.6 : 2 * level * heroLevel;
const clockOf: Record<CastleProducer, 'wood_at' | 'stone_at' | 'gold_at' | 'xp_at'> = { lumber: 'wood_at', quarry: 'stone_at', vault: 'gold_at', academy: 'xp_at' };
/** What is waiting at a building right now; it stops growing after eight hours uncollected. */
export const castlePending = (castle: CastleState, building: CastleProducer, heroLevel: number, nowMs: number) => {
  const level = castleLevel(castle, building);
  if (level < 1) return 0;
  const hours = Math.min(castleBufferHours, Math.max(0, (nowMs - Date.parse(castle[clockOf[building]])) / 3600000));
  return Math.floor(castleRate(building, level, heroLevel) * hours);
};
/** Why the next level cannot start, or null when the builders can begin. */
export const castleBlocker = (castle: CastleState, building: CastleBuilding, gold: number): string | null => {
  const next = castleLevel(castle, building) + 1;
  if (castle.construction) return 'Your builders are busy';
  if (next > castleMaxLevel) return 'Fully built';
  if (building !== 'keep' && next > castleLevel(castle, 'keep')) return 'Raise your Keep first';
  const cost = castleCost(building, next);
  if (castle.wood < cost.wood) return 'Not enough Wood';
  if (castle.stone < cost.stone) return 'Not enough Stone';
  if (gold < cost.gold) return 'Not enough Gold';
  return null;
};
export const castleEffect = (building: CastleBuilding, level: number, heroLevel: number) => {
  if (level < 1) return 'Not built';
  if (building === 'keep') return `Buildings up to level ${level}`;
  if (building === 'store') return `Holds ${castleStorageCap(level).toLocaleString()} of each`;
  if (building === 'quarters') return `Builds ${Math.min(50, 5 * level)}% faster`;
  if (building === 'farm') return `Feeds ${3 * level} soldiers`;
  if (building === 'barracks') return `Houses ${2 * level} soldiers`;
  if (building === 'walls') return `+${5 * level}% defence in raids`;
  if (building === 'trader') return `${traderRate(level)} back per 100 traded`;
  if (!isProducer(building)) return '';
  const unit = { wood: 'Wood', stone: 'Stone', gold: 'Gold', xp: 'XP' }[producerYield[building]];
  return `${castleRate(building, level, heroLevel).toLocaleString()} ${unit} / hour`;
};
/** The caravan: surplus Wood and Stone leave the castle in loads and come back as Gold and Experience. */
export const caravanLoad = 100;
export const caravanMaxLoads = 50;
export const caravanGold = (heroLevel: number, loads: number) => Math.floor(40 * Math.max(1, heroLevel) ** 0.6 * loads);
export const caravanXp = (heroLevel: number, loads: number) => 8 * heroLevel * loads;
export const caravanLoadsReady = (castle: Pick<CastleState, 'wood' | 'stone'>) => Math.min(caravanMaxLoads, Math.floor(Math.min(castle.wood, castle.stone) / caravanLoad));

/** The Trader: 100 of one resource for a smaller share of the other, or 100 of either for Gold. */
export const traderLoad = 100;
export const traderRate = (traderLevel: number) => Math.min(95, 50 + 5 * traderLevel);
export const traderGoldPrice = (traderLevel: number, heroLevel: number) => Math.floor(120 * Math.max(1, heroLevel) ** 0.6 * (1 - Math.min(0.4, 0.02 * traderLevel)));
/** Soldiers, identical to `dawn_soldiers()` in the database: each adds raid attack and plunder in whole percent. Some fall in every raid. */
export const soldierKinds = ['vampire', 'werewolf', 'ghoul', 'banshee', 'gargoyle', 'knight'] as const;
export type SoldierKind = (typeof soldierKinds)[number];
export type Army = Record<SoldierKind, number>;
export const soldierDefinitions: Record<SoldierKind, { name: string; gold: number; resource: 'wood' | 'stone'; attack: number; plunder: number; blurb: string }> = {
  vampire: { name: 'Vampire Soldier', gold: 60, resource: 'stone', attack: 2, plunder: 0, blurb: '+2% raid attack each' },
  werewolf: { name: 'Werewolf Soldier', gold: 40, resource: 'wood', attack: 1, plunder: 3, blurb: '+1% raid attack and +3% plunder each' },
  ghoul: { name: 'Ghoul Scavenger', gold: 30, resource: 'wood', attack: 0, plunder: 5, blurb: 'Cheap looter: +5% plunder each' },
  banshee: { name: 'Banshee', gold: 90, resource: 'wood', attack: 3, plunder: 2, blurb: '+3% raid attack and +2% plunder each' },
  gargoyle: { name: 'Gargoyle', gold: 110, resource: 'stone', attack: 4, plunder: 0, blurb: 'Stone brute: +4% raid attack each' },
  knight: { name: 'Death Knight', gold: 160, resource: 'stone', attack: 6, plunder: 1, blurb: 'Elite: +6% raid attack and +1% plunder each' },
};
export const soldierResourceCost = 30;
export const soldierGold = (kind: SoldierKind, heroLevel: number) => Math.floor(soldierDefinitions[kind].gold * Math.max(1, heroLevel) ** 0.6);
export const armyOf = (castle: Pick<CastleState, 'army'> | null | undefined): Army => Object.fromEntries(soldierKinds.map(kind => [kind, castle?.army?.[kind] ?? 0])) as Army;
export const armyTotal = (army: Partial<Army>) => soldierKinds.reduce((sum, kind) => sum + (army[kind] ?? 0), 0);
export const armyCapacity = (castle: CastleState | null | undefined) => 3 * castleLevel(castle, 'farm') + 2 * castleLevel(castle, 'barracks');
export const armyAttackPercent = (army: Partial<Army>) => soldierKinds.reduce((sum, kind) => sum + soldierDefinitions[kind].attack * (army[kind] ?? 0), 0);
export const armyPlunderPercent = (army: Partial<Army>) => soldierKinds.reduce((sum, kind) => sum + soldierDefinitions[kind].plunder * (army[kind] ?? 0), 0);
/** A quarter of each kind falls in a won raid (rounded down), half in a lost one (rounded up). */
export const armyLosses = (count: number, won: boolean) => won ? Math.floor(count * 0.25) : Math.ceil(count * 0.5);
