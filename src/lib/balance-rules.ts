/**
 * Bloodline and class balance.
 *
 * One table each for the four races and the four classes, so the traits shown at
 * character creation, the client-side battle previews (`heroHealth`, mission and
 * Catacomb Gold) and the tests can never drift apart. The authoritative combat
 * function in the database reads the same numbers.
 */

export type RaceName = 'Human' | 'Elf' | 'Spirit' | 'Vampire';
export type ClassName = 'Bloodwarrior' | 'Necromancer' | 'Plague Bringer' | 'Shadow Assassin';

/** A race's full kit. Multipliers are applied where the number is used. */
export type RaceBalance = {
  /** Multiplier on mission and Catacomb Gold. */
  gold: number;
  /** Multiplier on maximum health. */
  health: number;
  /** Added dodge chance. */
  dodge: number;
  /** Multiplier on damage dealt. */
  damage: number;
  /** Multiplier on damage taken. */
  taken: number;
  /** Critical hit multiplier. */
  crit: number;
  /** Added life stolen per hit. */
  lifesteal: number;
  /** Added incoming-damage resistance. */
  resist: number;
  /** One-line strength shown at character creation. */
  passive: string;
  /** One-line trade-off shown at character creation. */
  weakness: string;
};

export const raceBalance: Record<RaceName, RaceBalance> = {
  Human: {
    gold: 1.08, health: 1.06, dodge: 0, damage: 1, taken: 1, crit: 1.9, lifesteal: 0, resist: 0,
    passive: '+8% mission Gold · +6% health',
    weakness: 'Critical hits deal 190% instead of 200%',
  },
  Elf: {
    gold: 1, health: 0.94, dodge: 0.08, damage: 1, taken: 1, crit: 2, lifesteal: 0, resist: 0,
    passive: '+8% dodge chance',
    weakness: '−6% health',
  },
  Spirit: {
    gold: 1, health: 1, dodge: 0, damage: 0.94, taken: 1, crit: 2, lifesteal: 0, resist: 0.08,
    passive: '+8% damage resistance',
    weakness: 'Deals 6% less damage',
  },
  Vampire: {
    gold: 1, health: 1, dodge: 0, damage: 1, taken: 1.06, crit: 2.2, lifesteal: 0.04, resist: 0,
    passive: 'Critical hits deal 220% · +4% life stolen',
    weakness: 'Takes 6% more damage',
  },
};

/** A neutral kit for any bloodline the game does not know about. */
const neutralRace: RaceBalance = {
  gold: 1, health: 1, dodge: 0, damage: 1, taken: 1, crit: 2, lifesteal: 0, resist: 0, passive: '', weakness: '',
};

export const raceMod = (race: string): RaceBalance => raceBalance[race as RaceName] ?? neutralRace;
/** Mission and Catacomb Gold multiplier for a bloodline. */
export const raceGoldMod = (race: string) => raceMod(race).gold;
/** Maximum-health multiplier for a bloodline. */
export const raceHealthMod = (race: string) => raceMod(race).health;

/** The one trained attribute each class is built around — every class gets its own. */
export const classMainAttribute: Record<ClassName, { key: string; name: string; stat: string }> = {
  'Bloodwarrior': { key: 'strength', name: 'Strength', stat: 'str' },
  'Shadow Assassin': { key: 'dexterity', name: 'Dexterity', stat: 'agi' },
  'Necromancer': { key: 'intelligence', name: 'Intelligence', stat: 'mag' },
  'Plague Bringer': { key: 'constitution', name: 'Constitution', stat: 'vit' },
};

/**
 * The defensive counter each class holds against another class's main-attribute
 * attacks. Bloodwarrior turns aside Dexterity, Dexterity smothers Intelligence,
 * Intelligence shrugs off Constitution, and Constitution outlasts Strength — a
 * clean four-class cycle where every class also has a class that beats it.
 */
export const classCounter: Record<ClassName, { counters: ClassName; reduction: number; note: string }> = {
  'Bloodwarrior': { counters: 'Shadow Assassin', reduction: 0.1, note: 'Steel turns aside the assassin’s quick blades.' },
  'Shadow Assassin': { counters: 'Necromancer', reduction: 0.1, note: 'Silence smothers a spell before it lands.' },
  'Necromancer': { counters: 'Plague Bringer', reduction: 0.1, note: 'The dead do not sicken twice.' },
  'Plague Bringer': { counters: 'Bloodwarrior', reduction: 0.1, note: 'A warrior cannot cleave what will not stop breathing.' },
};

/** Counter bonuses never exceed this share of incoming damage. */
export const counterCap = 0.1;

/** The share of damage a defender ignores from an attacker's main-attribute attacks, capped at 10%. */
export const counterReduction = (defender: string, attacker: string) => {
  const rule = classCounter[defender as ClassName];
  if (!rule || rule.counters !== attacker) return 0;
  return Math.min(counterCap, rule.reduction);
};

export const classMainAttributeOf = (className: string) => classMainAttribute[className as ClassName];
export const classCounterOf = (className: string) => classCounter[className as ClassName];
/** "Strength path · counters Shadow Assassin (−10% damage)" for the class screen. */
export const classPathLabel = (className: string) => {
  const main = classMainAttributeOf(className);
  const counter = classCounterOf(className);
  if (!main || !counter) return '';
  return `${main.name} path · counters ${counter.counters} (−${Math.round(Math.min(counterCap, counter.reduction) * 100)}% damage)`;
};
