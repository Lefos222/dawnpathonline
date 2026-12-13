import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EquipmentInventory } from "@/components/game/equipment-inventory";
import type { Character, GameItem } from "@/lib/game-rules";

const doubled: GameItem = {
  id: "i1",
  name: "Initiate Bloodforged Weapon",
  rarity: "Common",
  slot: "Main Hand",
  stat: "str",
  stats: { str: 7, pen: 3 },
  level: 5,
  bonus: 7,
  equipped: false,
  sell: 120,
};

const worn: GameItem = {
  id: "i2",
  name: "Old Blade",
  rarity: "Common",
  slot: "Main Hand",
  stat: "str",
  level: 3,
  bonus: 4,
  equipped: true,
  sell: 60,
};

function character(overrides: Partial<Character> = {}): Character {
  return {
    id: "c",
    name: "Nyx",
    race: "Human",
    class: "Bloodwarrior",
    gender: "Female",
    level: 5,
    xp: 0,
    gold: 100,
    bloodstones: 5,
    blood_energy: 100,
    attributes: { str: 20, pen: 10 },
    bought: {},
    attribute_points: 0,
    activity: null,
    completed_missions: 0,
    inventory: [doubled],
    mount: null,
    daily_streak: 0,
    daily_date: null,
    shop_sold: [],
    refill_count: 0,
    equipment: { "Main Hand": worn },
    honor: 0,
    arena_ready_at: null,
    potion_inventory: {},
    potion_buffs: {},
    ...overrides,
  };
}

describe("multi-stat equipment", () => {
  it("shows every stat a piece grants", () => {
    render(<EquipmentInventory character={character()} busy={false} act={vi.fn()} />);
    fireEvent.click(screen.getByLabelText("Inspect Initiate Bloodforged Weapon"));
    expect(screen.getByText("Level 5 · +10 Strength")).toBeInTheDocument();
    expect(screen.getByText(/equipped \+4 Strength/)).toBeInTheDocument();
    expect(screen.getByText(/Upgrade/)).toBeInTheDocument();
  });
});
