import type { Character } from './game-rules';

export type DeedIcon =
  | 'swords'
  | 'skull'
  | 'trophy'
  | 'backpack'
  | 'shield'
  | 'coins'
  | 'gem'
  | 'flame'
  | 'rabbit'
  | 'flask'
  | 'scroll'
  | 'crown';

export type Deed = {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: DeedIcon;
  target: number;
  unit: string;
  progress: (character: Character | null) => number;
};

const gearOwned = (character: Character | null) =>
  character ? character.inventory.length + Object.keys(character.equipment ?? {}).length : 0;

const equippedCount = (character: Character | null) =>
  character ? Object.keys(character.equipment ?? {}).length : 0;

const potionsHeld = (character: Character | null) =>
  character
    ? Object.values(character.potion_inventory ?? {}).reduce((total, qty) => total + Number(qty ?? 0), 0)
    : 0;

/** Deeds award the hero a title — the Shakes & Fidget-style bragging right above the name. */
export const deeds: Deed[] = [
  {
    id: 'first-blood',
    name: 'First Blood',
    title: 'the Newly Risen',
    description: 'Complete your first adventure.',
    icon: 'swords',
    target: 1,
    unit: 'adventure',
    progress: (character) => character?.completed_missions ?? 0,
  },
  {
    id: 'road-warden',
    name: 'Road Warden',
    title: 'Road Warden',
    description: 'Complete ten adventures.',
    icon: 'scroll',
    target: 10,
    unit: 'adventures',
    progress: (character) => character?.completed_missions ?? 0,
  },
  {
    id: 'abyss-veteran',
    name: 'Abyss Veteran',
    title: 'Veteran of the Abyss',
    description: 'Complete fifty adventures.',
    icon: 'skull',
    target: 50,
    unit: 'adventures',
    progress: (character) => character?.completed_missions ?? 0,
  },
  {
    id: 'blooded',
    name: 'Blooded',
    title: 'Blooded',
    description: 'Reach level 10.',
    icon: 'flame',
    target: 10,
    unit: 'levels',
    progress: (character) => character?.level ?? 0,
  },
  {
    id: 'elder',
    name: 'Elder of the Night',
    title: 'Elder of the Night',
    description: 'Reach level 25.',
    icon: 'gem',
    target: 25,
    unit: 'levels',
    progress: (character) => character?.level ?? 0,
  },
  {
    id: 'sovereign',
    name: 'Sovereign',
    title: 'Sovereign of Dawn',
    description: 'Reach level 50.',
    icon: 'crown',
    target: 50,
    unit: 'levels',
    progress: (character) => character?.level ?? 0,
  },
  {
    id: 'contender',
    name: 'Contender',
    title: 'Arena Contender',
    description: 'Earn 50 Honor in the Blood Arena.',
    icon: 'trophy',
    target: 50,
    unit: 'honor',
    progress: (character) => character?.honor ?? 0,
  },
  {
    id: 'champion',
    name: 'Champion of the Arena',
    title: 'Arena Champion',
    description: 'Earn 250 Honor in the Blood Arena.',
    icon: 'trophy',
    target: 250,
    unit: 'honor',
    progress: (character) => character?.honor ?? 0,
  },
  {
    id: 'collector',
    name: 'Collector',
    title: 'Collector of Relics',
    description: 'Own eight pieces of equipment at once.',
    icon: 'backpack',
    target: 8,
    unit: 'pieces',
    progress: gearOwned,
  },
  {
    id: 'fully-armed',
    name: 'Fully Armed',
    title: 'the Armed',
    description: 'Wear equipment in all ten positions.',
    icon: 'shield',
    target: 10,
    unit: 'positions',
    progress: equippedCount,
  },
  {
    id: 'coinkeeper',
    name: 'Coinkeeper',
    title: 'the Coinkeeper',
    description: 'Hold 5,000 Gold at once.',
    icon: 'coins',
    target: 5000,
    unit: 'gold',
    progress: (character) => character?.gold ?? 0,
  },
  {
    id: 'petal-bearer',
    name: 'Petal Bearer',
    title: 'Bearer of Petals',
    description: 'Hold 500 Red Petals at once.',
    icon: 'flame',
    target: 500,
    unit: 'petals',
    progress: (character) => character?.bloodstones ?? 0,
  },
  {
    id: 'devoted',
    name: 'Devoted',
    title: 'the Devoted',
    description: 'Keep a seven-day offering streak.',
    icon: 'gem',
    target: 7,
    unit: 'days',
    progress: (character) => character?.daily_streak ?? 0,
  },
  {
    id: 'night-rider',
    name: 'Night Rider',
    title: 'Rider of the Night',
    description: 'Rent a mount from the Stable.',
    icon: 'rabbit',
    target: 1,
    unit: 'mount',
    progress: (character) => (character?.mount ? 1 : 0),
  },
  {
    id: 'alchemist',
    name: 'Alchemist',
    title: 'the Alchemist',
    description: 'Keep three elixirs in your pack.',
    icon: 'flask',
    target: 3,
    unit: 'elixirs',
    progress: potionsHeld,
  },
];

export function deedProgress(deed: Deed, character: Character | null): number {
  const value = Math.floor(deed.progress(character));
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(deed.target, value));
}

export function isDeedUnlocked(deed: Deed, character: Character | null): boolean {
  return deedProgress(deed, character) >= deed.target;
}

export function unlockedDeeds(character: Character | null): Deed[] {
  return deeds.filter((deed) => isDeedUnlocked(deed, character));
}

export function isTitleUnlocked(title: string, character: Character | null): boolean {
  return unlockedDeeds(character).some((deed) => deed.title === title);
}

export const WORN_TITLE_KEY = 'dawn-worn-title';

export function readWornTitle(): string {
  try {
    return localStorage.getItem(WORN_TITLE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function writeWornTitle(title: string): void {
  try {
    if (title) localStorage.setItem(WORN_TITLE_KEY, title);
    else localStorage.removeItem(WORN_TITLE_KEY);
  } catch {
    // Storage can be blocked; a title is cosmetic and may simply not persist.
  }
}
