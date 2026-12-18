import { attributeGroups, goldScale, itemPower, type Character, type GameItem } from './game-rules';

/** Gems and weapon enchanting. Every number here mirrors `dawn_arcane` / `dawn_gem_stats` in the database, which decide the real outcome; days are UTC days. */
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
/** Sockets belong to the hero's equipment places: the weapon place has two, every other place one. */
export const gemSockets = [
  { slot: 'Main Hand', label: 'Weapon · socket I' }, { slot: 'Main Hand II', label: 'Weapon · socket II' }, { slot: 'Off-Hand / Relic', label: 'Off-Hand / Relic' },
  { slot: 'Head', label: 'Head' }, { slot: 'Chest', label: 'Chest' }, { slot: 'Gloves', label: 'Gloves' }, { slot: 'Boots', label: 'Boots' },
  { slot: 'Amulet', label: 'Amulet' }, { slot: 'Ring', label: 'Ring' }, { slot: 'Talisman', label: 'Talisman' }, { slot: 'Cloak', label: 'Cloak' },
] as const;
export const weaponSockets = gemSockets.filter(socket => socket.slot.startsWith('Main Hand')).length;
export const utcDay = (milliseconds: number) => new Date(milliseconds).toISOString().slice(0, 10);
export const gemDigsToday = (hero: Pick<Character, 'gem_day' | 'gem_digs'>, now: number) => hero.gem_day === utcDay(now) ? hero.gem_digs ?? 0 : 0;
export type HeldGem = { key: string; kind: GemKind; level: number; count: number };
export const gemPouch = (gems: Record<string, number> | undefined): HeldGem[] => Object.entries(gems ?? {}).flatMap(([key, count]) => {
  const [kind, level] = key.split(':');
  return isGemKind(kind) && count > 0 ? [{ key, kind, level: Number(level) || 1, count }] : [];
}).sort((a, b) => gemKinds.indexOf(a.kind) - gemKinds.indexOf(b.kind) || b.level - a.level);

/** Enchanting the worn weapon: Gold grows with the weapon's total power and with every enchantment already on it; each one adds a twentieth (at least 1) to every attribute on the weapon. No highest enchantment. */
export const enchantGold = (weapon: Pick<GameItem, 'stat' | 'bonus' | 'stats' | 'enchant'>) => itemPower(weapon) * 15 * ((weapon.enchant ?? 0) + 1);
export const enchantGain = (value: number) => Math.max(1, Math.floor(value / 20));
