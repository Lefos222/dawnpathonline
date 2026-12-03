import { describe, expect, it } from "vitest";
import { baseGearBonus, gearQuality } from "@/lib/gear-quality";

describe("gear quality", () => {
  it("treats the catalog value as the base forging", () => {
    expect(baseGearBonus(10, "Common")).toBe(11);
    expect(baseGearBonus(10, "Rare")).toBe(15);
    expect(gearQuality({ level: 10, rarity: "Rare", bonus: 15 })).toEqual({
      extra: 0,
      label: null,
    });
  });

  it("labels pieces that rolled above their base", () => {
    expect(gearQuality({ level: 10, rarity: "Common", bonus: 12 })).toEqual({
      extra: 1,
      label: "Fine",
    });
    expect(gearQuality({ level: 10, rarity: "Uncommon", bonus: 15 })).toEqual({
      extra: 2,
      label: "Superior",
    });
    expect(gearQuality({ level: 10, rarity: "Epic", bonus: 20 })).toEqual({
      extra: 3,
      label: "Masterwork",
    });
  });
});
