import type { Character } from './game-rules';

/**
 * Combat numbers are derived from the same attributes, class and race the
 * authoritative duel function uses, so the character sheet never promises a
 * number the server would not honour.
 */
export type CombatStats = {
  maxHp: number;
  attack: number;
  critChance: number;
  critDamage: number;
  evasion: number;
  accuracy: number;
  warding: number;
  penetration: number;
  lifesteal: number;
  rating: number;
};

const EMPTY_STATS: CombatStats = {
  maxHp: 0,
  attack: 0,
  critChance: 0,
  critDamage: 2,
  evasion: 0,
  accuracy: 1,
  warding: 0,
  penetration: 0,
  lifesteal: 0,
  rating: 0,
};

export function combatStats(character: Character | null): CombatStats {
  if (!character) return EMPTY_STATS;
  const level = Math.max(1, character.level);
  const attributes = character.attributes ?? {};
  const str = attributes['str'] ?? 10;
  const agi = attributes['agi'] ?? 10;
  const mag = attributes['mag'] ?? 10;
  const vit = attributes['vit'] ?? 10;
  const lck = attributes['lck'] ?? 10;
  const wis = attributes['wis'] ?? 10;
  const pre = attributes['pre'] ?? 10;
  const spd = attributes['spd'] ?? 10;
  const arm = attributes['arm'] ?? 10;
  const res = attributes['res'] ?? 10;
  const pen = attributes['pen'] ?? 10;
  const lee = attributes['lee'] ?? 10;

  const attackStat = character.class === 'Bloodwarrior' ? str
    : character.class === 'Shadow Assassin' ? agi
      : character.class === 'Plague Bringer' ? (wis + mag) / 2
        : mag;

  let maxHp = vit * 5 * (level + 1);
  if (character.class === 'Bloodwarrior') maxHp = Math.floor(maxHp * 1.05);

  let critChance = Math.min(0.5, (lck + pre) / 200);
  let evasion = Math.min(0.4, (agi + spd) / 300);
  if (character.class === 'Shadow Assassin') {
    critChance += 0.05;
    evasion += 0.05;
  }
  if (character.race === 'Elf') evasion *= 1.03;

  return {
    maxHp,
    attack: Math.floor((10 + level * 2) * (1 + attackStat / 10)),
    critChance,
    critDamage: character.race === 'Vampire' ? 2.06 : 2,
    evasion: Math.min(1, evasion),
    accuracy: 1,
    warding: Math.min(0.65, (arm + res) / (level * 200)),
    penetration: pen / 500,
    lifesteal: Math.min(0.15, lee / 1000),
    rating: Math.round(str + agi + mag + vit + lck + wis + pre + spd + arm + res + pen + lee),
  };
}

export type CombatStatRow = { key: string; label: string; value: string; hint: string };

export function combatStatRows(stats: CombatStats): CombatStatRow[] {
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  return [
    { key: 'attack', label: 'Attack', value: stats.attack.toLocaleString(), hint: 'Base damage before mitigation. Class weapon stat drives it.' },
    { key: 'maxHp', label: 'Maximum HP', value: stats.maxHp.toLocaleString(), hint: 'Vitality × 5 × (level + 1); Bloodwarriors gain 5%.' },
    { key: 'warding', label: 'Warding', value: percent(stats.warding), hint: 'Armor and resistance reduce incoming duel damage.' },
    { key: 'crit', label: 'Critical chance', value: percent(stats.critChance), hint: 'Luck and precision, capped at 50%; the Assassin bloodline adds 5%.' },
    { key: 'critDamage', label: 'Critical damage', value: `${Math.round(stats.critDamage * 100)}%`, hint: 'Damage on a critical strike. Vampires strike for 206%.' },
    { key: 'evasion', label: 'Evasion', value: percent(stats.evasion), hint: 'Agility and speed. Capped at 40%; Elves and Assassins evade more.' },
    { key: 'accuracy', label: 'Accuracy', value: percent(stats.accuracy), hint: 'Attacks always connect; only the defender’s evasion can turn them aside.' },
    { key: 'penetration', label: 'Penetration', value: percent(stats.penetration), hint: 'Pierces the opponent’s warding; each point adds 0.2% damage.' },
    { key: 'lifesteal', label: 'Lifesteal', value: percent(stats.lifesteal), hint: 'Heals a share of damage dealt. Capped at 15%.' },
    { key: 'rating', label: 'Combat rating', value: stats.rating.toLocaleString(), hint: 'The sum of every attribute — the number Arena rivals are matched on.' },
  ];
}

export type BloodlineArt = {
  name: string;
  cadence: string;
  description: string;
  multiplier: number;
  effect: string;
};

export const bloodlineArts: Record<string, BloodlineArt> = {
  Bloodwarrior: {
    name: 'Blood Cleave',
    cadence: 'Every third round',
    description: 'A wide, brutal arc that tears through armour and drinks the blood it spills.',
    multiplier: 1.5,
    effect: '150% weapon damage · 20% chance to mend 5% of maximum health.',
  },
  Necromancer: {
    name: 'Soul Drain',
    cadence: 'Every third round',
    description: 'Siphons the enemy’s life through a tether of grave-light and knits your own wounds.',
    multiplier: 1.2,
    effect: '120% weapon damage · heals 8% of the damage dealt.',
  },
  'Plague Bringer': {
    name: 'Pestilence',
    cadence: 'Every third round',
    description: 'A crawling blight that lingers after the strike and eats at everything it touches.',
    multiplier: 1,
    effect: 'Applies poison for 3 rounds (5% of enemy maximum HP per round, capped at 10%) · +8% damage while poisoned.',
  },
  'Shadow Assassin': {
    name: 'Shadow Execution',
    cadence: 'Every third round',
    description: 'A single step through the dark, and a blade where the heart used to be.',
    multiplier: 1.75,
    effect: '175% weapon damage · +20% critical chance on that strike.',
  },
};

export function artDamage(character: Character | null, stats: CombatStats): number {
  const art = character ? bloodlineArts[character.class] : undefined;
  return Math.floor(stats.attack * (art?.multiplier ?? 1));
}

export type HonorTier = { name: string; min: number; accent: string };

export const honorTiers: HonorTier[] = [
  { name: 'Ashen', min: 0, accent: 'the unproven' },
  { name: 'Blooded', min: 50, accent: 'the tested' },
  { name: 'Crimson', min: 150, accent: 'the feared' },
  { name: 'Warlord', min: 300, accent: 'of the pit' },
  { name: 'Sovereign', min: 600, accent: 'of blood' },
];

export function honorTier(honor: number): HonorTier {
  let current = honorTiers[0]!;
  for (const tier of honorTiers) if (honor >= tier.min) current = tier;
  return current;
}

export function nextHonorTier(honor: number): HonorTier | null {
  return honorTiers.find((tier) => tier.min > honor) ?? null;
}

export function honorTierProgress(honor: number): number {
  const current = honorTier(honor);
  const next = nextHonorTier(honor);
  if (!next) return 1;
  return Math.max(0, Math.min(1, (honor - current.min) / (next.min - current.min)));
}

export type ProgressionMilestone = { level: number; label: string; detail: string };

export const progressionMilestones: ProgressionMilestone[] = [
  { level: 1, label: 'Initiate gear', detail: 'Tier I equipment appears in the Weapon Shop and Magic Shop.' },
  { level: 5, label: 'Adept gear', detail: 'Tier II equipment unlocks, and every fifth level grants 2 Red Petals.' },
  { level: 12, label: 'Elder gear', detail: 'Tier III equipment unlocks in both shops.' },
  { level: 25, label: 'Sovereign gear', detail: 'Tier IV equipment — the finest the graveforger sells.' },
];

export const progressionPerks = [
  'Every level grants 5 attribute points.',
  'Every fifth level grants 2 Red Petals.',
  'Training with Gold and spending attribute points both raise the same twelve attributes.',
  'Missions and hunts award experience; the level curve is uncapped.',
];

export type ArenaHistoryEntry = {
  id: string;
  victory: boolean;
  honor: number;
  gold: number;
  createdAt: string;
  opponent: { name: string; class: string; gender: string; race: string } | null;
};

export function arenaRecord(history: ArenaHistoryEntry[]): { wins: number; losses: number } {
  return history.reduce((record, entry) => {
    if (entry.victory) record.wins += 1;
    else record.losses += 1;
    return record;
  }, { wins: 0, losses: 0 });
}
