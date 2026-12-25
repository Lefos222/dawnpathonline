import { attributeGroups, goldScale, tierBonus, type Character, type GameItem } from './game-rules';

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
export const gemBonus = (gemLevel: number) => 9 + 6 * gemLevel;
/** The level of gem the mine yields and the Gemwright sells: one more for every ten hero levels past fifty, without end. */
export const gemMineLevel = (heroLevel: number) => 1 + Math.floor(Math.max(0, heroLevel - gemUnlockLevel) / 10);
export const gemFreeDigs = 3;
export const gemMaxDigs = 8;
export const gemDigPetals = 2;
export const gemDigCost = (digsToday: number) => digsToday < gemFreeDigs ? 0 : gemDigPetals;
export const gemPrice = (heroLevel: number) => Math.floor(goldScale(heroLevel) * 160 * gemMineLevel(heroLevel));
/** Three equal gems fuse into one of the next level; there is no highest gem. */
export const gemFuseCount = 3;
export const gemFuseGold = (heroLevel: number, gemLevel: number) => Math.floor(goldScale(heroLevel) * 40 * gemLevel);
/** Three loose gems of one level, whatever their kinds, meld into one random gem of the next level for the same price. */
export const gemMeldLevels = (held: readonly HeldGem[]) => { const counts = new Map<number, number>(); for (const gem of held) counts.set(gem.level, (counts.get(gem.level) ?? 0) + gem.count); return [...counts].filter(([, count]) => count >= gemFuseCount).map(([level]) => level).sort((a, b) => a - b); };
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

export const rarityTier = (item: Pick<GameItem, 'tier' | 'rarity'>) => Math.min(3, Math.max(0, item.tier ?? ({ Uncommon: 1, Rare: 2, Epic: 3, Legendary: 3 } as Record<string, number>)[item.rarity] ?? 0));
/** What a piece grants before enchanting, at a level and rarity. Mirrors `dawn_forge_item`. */
export const forgedStats = (item: Pick<GameItem, 'stat' | 'secondary' | 'extra'>, level: number, tier: number) => {
  const main = tierBonus(level, tier), half = Math.max(1, Math.floor(main / 2)), stats: Record<string, number> = { [item.stat ?? 'str']: main };
  for (const more of [item.secondary, ...(item.extra ?? [])]) if (more && !(more in stats)) stats[more] = half;
  return stats;
};
const total = (stats: Record<string, number>) => Object.values(stats).reduce((sum, value) => sum + value, 0);
/** Enchanting the worn weapon: Gold follows the weapon's own power and climbs with every enchantment; each adds at least 2, or 6%, to every attribute on it. No highest enchantment. Mirrors `dawn_arcane`. */
export const enchantGold = (weapon: GameItem) => Math.floor(total(forgedStats(weapon, weapon.level, rarityTier(weapon))) * 6 * ((weapon.enchant ?? 0) + 1) ** 1.2);
export const enchantGain = (value: number) => Math.max(2, Math.ceil(value * 6 / 100));

/** The Anvil: spare gear breaks into Blood Iron, which raises worn gear to the hero's level or lifts its rarity. Mirrors `dawn_smith`. */
export const salvageIron = (tier: number) => [1, 3, 7, 15][tier] ?? 1;
export const reforgeCost = (heroLevel: number, tier: number) => ({ gold: Math.floor(goldScale(heroLevel) * 60 * (1 + 0.75 * tier)), iron: 2 + 2 * tier });
export const temperCost = (heroLevel: number, tier: number) => ({ gold: Math.floor(goldScale(heroLevel) * 200 * (tier + 1)), iron: [12, 30, 70][tier] ?? 0 });
