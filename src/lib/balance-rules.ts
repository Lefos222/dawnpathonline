/**
 * Bloodline and class balance.
 *
 * One table each for the four races and the four classes, so the traits shown at
 * character creation, the client-side battle previews (`heroHealth`, mission and
 * Catacomb Gold) and the tests can never drift apart. The authoritative combat
 * function in the database reads the same numbers.
 */

export type RaceName = 'Human' | 'Elf' | 'Spirit' | 'Vampire';
export type ClassName = 'Bloodwarrior' | 'Necromancer' | 'Plague Bringer' | 'Shadow Assassin' | 'MageKnight';
/** The four classes of the counter cycle; the MageKnight stands outside it. */
export type CycleClass = Exclude<ClassName, 'MageKnight'>;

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
  // The hybrid: its blows are the average of Strength and Intelligence (`dawn_combat`, `dawn_arena`).
  'MageKnight': { key: 'strength', name: 'Strength & Intelligence', stat: 'str' },
};

/**
 * The defensive counter each class holds against another class's main-attribute
 * attacks. Bloodwarrior turns aside Dexterity, Dexterity smothers Intelligence,
 * Intelligence shrugs off Constitution, and Constitution outlasts Strength — a
 * clean four-class cycle where every class also has a class that beats it.
 */
export const classCounter: Record<CycleClass, { counters: CycleClass; reduction: number; note: string }> = {
  'Bloodwarrior': { counters: 'Shadow Assassin', reduction: 0.1, note: 'Steel turns aside the assassin’s quick blades.' },
  'Shadow Assassin': { counters: 'Necromancer', reduction: 0.1, note: 'Silence smothers a spell before it lands.' },
  'Necromancer': { counters: 'Plague Bringer', reduction: 0.1, note: 'The dead do not sicken twice.' },
  'Plague Bringer': { counters: 'Bloodwarrior', reduction: 0.1, note: 'A warrior cannot cleave what will not stop breathing.' },
};

/** Counter bonuses never exceed this share of incoming damage. */
export const counterCap = 0.1;

/** The share of damage a defender ignores from an attacker's main-attribute attacks, capped at 10%. */
export const counterReduction = (defender: string, attacker: string) => {
  const rule = classCounterOf(defender);
  if (!rule || rule.counters !== attacker) return 0;
  return Math.min(counterCap, rule.reduction);
};

export const classMainAttributeOf = (className: string) => classMainAttribute[className as ClassName];
export function classCounterOf(className: string): { counters: CycleClass; reduction: number; note: string } | undefined { return (classCounter as Record<string, { counters: CycleClass; reduction: number; note: string }>)[className]; }
/** "Strength path · counters Shadow Assassin (−10% damage)" for the class screen. */
export const classPathLabel = (className: string) => {
  const main = classMainAttributeOf(className);
  const counter = classCounterOf(className);
  if (!main) return '';
  if (!counter) return `${main.name} path`;
  return `${main.name} path · counters ${counter.counters} (−${Math.round(Math.min(counterCap, counter.reduction) * 100)}% damage)`;
};

/**
 * Each class's full kit as shown at character creation. The numbers repeat what the
 * database combat function (`dawn_combat`) applies: the signature power lands every
 * third round, the talent is always on. Change both together.
 */
export type ClassKit = {
  role: string;
  ability: string;
  abilityText: string;
  talent: string;
  talentText: string;
  passive: string;
};

export const classTalent = {
  /** Bloodwarrior damage multiplier while below half health. */
  bloodRage: 1.15,
  /** Share of the enemy's first blow a Necromancer takes. */
  boneWard: 0.5,
  /** Share of a poisoned enemy's blow a Plague Bringer takes. */
  miasma: 0.92,
  /** The Shadow Assassin's guaranteed critical lands on this round. */
  ambushRound: 1,
  /** MageKnight damage multiplier on every second round. */
  runeblade: 1.12,
  /** Share of the enemy's next blow a MageKnight takes after a Runic Strike. */
  spellGuard: 0.75,
} as const;

export const classKit = {
  'Bloodwarrior': {
    role: 'Frontline bruiser',
    ability: 'Blood Cleave',
    abilityText: 'Every third round: a 150% blow, with a 1 in 5 chance to heal 5% health.',
    talent: 'Blood Rage',
    talentText: `Below half health, every blow lands ${Math.round((classTalent.bloodRage - 1) * 100)}% harder.`,
    passive: '+8% damage · +5% health',
  },
  'Necromancer': {
    role: 'Dark caster',
    ability: 'Soul Drain',
    abilityText: 'Every third round: a 140% spell that returns 15% of its damage as health.',
    talent: 'Bone Ward',
    talentText: `The enemy’s first blow of a fight is cut by ${Math.round((1 - classTalent.boneWard) * 100)}%.`,
    passive: '+20% damage',
  },
  'Plague Bringer': {
    role: 'Enduring poisoner',
    ability: 'Pestilence',
    abilityText: 'Every third round: a 110% blow that poisons the enemy for three rounds, up to a quarter of its health in all.',
    talent: 'Miasma',
    talentText: `Poisoned enemies strike ${Math.round((1 - classTalent.miasma) * 100)}% weaker.`,
    passive: '+4% damage · +8% more against poisoned enemies',
  },
  'Shadow Assassin': {
    role: 'Swift executioner',
    ability: 'Shadow Execution',
    abilityText: 'Every third round: a 160% strike with +20% critical chance.',
    talent: 'Ambush',
    talentText: 'The opening strike of every fight is always critical.',
    passive: '+5% critical chance · +5% dodge',
  },
} as Record<ClassName, ClassKit>;

classKit['MageKnight'] = {
  role: 'Armoured battlemage',
  ability: 'Runic Strike',
  abilityText: `Every third round: a 135% blow, and the enemy’s next strike is cut by ${Math.round((1 - classTalent.spellGuard) * 100)}%.`,
  talent: 'Runeblade',
  talentText: `Every second round the charged blade lands ${Math.round((classTalent.runeblade - 1) * 100)}% harder.`,
  passive: '+24% damage · strikes with Strength and Intelligence together',
};

export const classKitOf = (className: string): ClassKit | undefined => classKit[className as ClassName];
