import type { GameItem } from "./game-rules";

const rarityTier: Record<string, number> = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3 };

// The forge value every catalog piece is built from: level + 1, plus two per tier.
export const baseGearBonus = (level: number, rarity: string) =>
  level + 1 + (rarityTier[rarity] ?? 0) * 2;

// Some pieces come out of the forge better than their base: the extra stat above
// the base value is the piece's quality, so gear of the same tier still differs.
export const gearQuality = (item: Pick<GameItem, "level" | "rarity" | "bonus">) => {
  const extra = item.bonus - baseGearBonus(item.level, item.rarity);
  return {
    extra,
    label: extra >= 3 ? "Masterwork" : extra === 2 ? "Superior" : extra === 1 ? "Fine" : null,
  };
};
