import { attributeGroups, goldScale, type Character } from './game-rules';

/** Gems and the Dark Altar. Every number here mirrors `dawn_arcane` / `dawn_gem_stats` in the database, which decide the real outcome; days are UTC days. */
export const gemUnlockLevel = 50;
export const gemKinds = ['ruby', 'topaz', 'sapphire', 'onyx', 'opal'] as const;
export type GemKind = (typeof gemKinds)[number];
export const isGemKind = (kind: string | undefined): kind is GemKind => (gemKinds as readonly string[]).includes(kind ?? '');
/** Each gem feeds one trained attribute: it raises every stat inside that attribute. */
export const gemDefinitions: Record<GemKind, { name: string; group: string }> = {
  ruby: { name: 'Ruby', group: 'strength' }, topaz: { name: 'Topaz', group: 'dexterity' }, sapphire: { name: 'Sapphire', group: 'intelligence' },
  onyx: { name: 'Onyx', group: 'constitution' }, opal: { name: 'Opal', group: 'luck' },
};
export const gemAttribute = (kind: GemKind) => attributeGroups.find(group => group.key === gemDefinitions[kind].group)?.name ?? '';
export const gemBonus = (gemLevel: number) => 2 + 3 * gemLevel;
/** The level of gem the mine yields and the Gemwright sells: one more for every twenty hero levels past fifty, without end. */
export const gemMineLevel = (heroLevel: number) => 1 + Math.floor(Math.max(0, heroLevel - gemUnlockLevel) / 20);
export const gemFreeDigs = 3;
export const gemMaxDigs = 8;
export const gemDigPetals = 2;
export const gemDigCost = (digsToday: number) => digsToday < gemFreeDigs ? 0 : gemDigPetals;
export const gemPrice = (heroLevel: number) => Math.floor(goldScale(heroLevel) * 500 * gemMineLevel(heroLevel));
/** Three equal gems fuse into one of the next level; there is no highest gem. */
export const gemFuseCount = 3;
export const gemFuseGold = (heroLevel: number, gemLevel: number) => Math.floor(goldScale(heroLevel) * 120 * gemLevel);
export const utcDay = (milliseconds: number) => new Date(milliseconds).toISOString().slice(0, 10);
type Arcane = Pick<Character, 'gems' | 'gem_day' | 'gem_digs' | 'rite_date' | 'rite_streak' | 'rite_total'>;
export const gemDigsToday = (hero: Arcane, now: number) => hero.gem_day === utcDay(now) ? hero.gem_digs ?? 0 : 0;
export type HeldGem = { key: string; kind: GemKind; level: number; count: number };
export const gemPouch = (gems: Record<string, number> | undefined): HeldGem[] => Object.entries(gems ?? {}).flatMap(([key, count]) => {
  const [kind, level] = key.split(':');
  return isGemKind(kind) && count > 0 ? [{ key, kind, level: Number(level) || 1, count }] : [];
}).sort((a, b) => gemKinds.indexOf(a.kind) - gemKinds.indexOf(b.kind) || b.level - a.level);

/** The Dark Altar: one rite a day. A streak of days raises the gift by 5% a day up to thirty days; every seventh rite grants Dark Favor. */
export const riteKinds = ['greed', 'lore', 'vigor'] as const;
export type RiteKind = (typeof riteKinds)[number];
export const riteDone = (hero: Arcane, now: number) => hero.rite_date === utcDay(now);
export const riteNextStreak = (hero: Arcane, now: number) => hero.rite_date === utcDay(now - 86400000) ? (hero.rite_streak ?? 0) + 1 : 1;
export const riteMultiplier = (streak: number) => 1 + 0.05 * (Math.min(streak, 30) - 1);
export const riteGold = (heroLevel: number, streak: number) => Math.floor(goldScale(heroLevel) * 120 * riteMultiplier(streak));
export const riteXp = (heroLevel: number, streak: number) => Math.floor(heroLevel * 25 * riteMultiplier(streak));
export const riteBlood = 25;
export const favorEvery = 7;
export const favorPetals = 2;
export const darkFavor = (ritesTotal: number) => Math.floor(ritesTotal / favorEvery);
export const ritesToFavor = (ritesTotal: number) => favorEvery - ritesTotal % favorEvery;
