import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EquipmentInventory } from "@/components/game/equipment-inventory";
import type { Character, GameItem } from "@/lib/game-rules";

const blade: GameItem = {
  id: "i1",
  name: "Bloodforged Blade",
  rarity: "Common",
  slot: "Main Hand",
  stat: "str",
  level: 5,
  bonus: 7,
  equipped: false,
  sell: 120,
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
    attributes: { str: 20 },
    bought: {},
    attribute_points: 0,
    activity: null,
    completed_missions: 0,
    inventory: [blade],
    mount: null,
    daily_streak: 0,
    daily_date: null,
    shop_sold: [],
    refill_count: 0,
    equipment: {},
    honor: 0,
    arena_ready_at: null,
    potion_inventory: {},
    potion_buffs: {},
    ...overrides,
  };
}

describe("selling equipment", () => {
  it("keeps pre-existing surplus items reachable after capacity is reduced", () => {
    const items = Array.from({ length: 15 }, (_, index) => ({ ...blade, id: `old-${index}`, name: `Old Blade ${index}` }));
    const act = vi.fn();
    render(<EquipmentInventory character={character({ inventory: items })} busy={false} act={act} />);
    expect(screen.queryByLabelText("Inspect Old Blade 14")).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Next stored items"));
    fireEvent.click(screen.getByLabelText("Inspect Old Blade 14"));
    fireEvent.click(screen.getByText(/Sell · 120/));
    fireEvent.click(screen.getByText("Confirm sale"));
    expect(act).toHaveBeenCalledWith("sell", { id: "old-14", confirmed: true });
  });

  it("confirms and sells an inspected weapon", () => {
    const act = vi.fn();
    render(<EquipmentInventory character={character()} busy={false} act={act} />);
    fireEvent.click(screen.getByLabelText("Inspect Bloodforged Blade"));
    expect(screen.getByText(/Fine forging/)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Sell · 120/));
    expect(screen.getByText("Sell Bloodforged Blade for 120 Gold?")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Confirm sale"));
    expect(act).toHaveBeenCalledWith("sell", { id: "i1", confirmed: true });
  });

  it("asks for an unequip before selling a worn weapon", () => {
    const act = vi.fn();
    render(
      <EquipmentInventory
        character={character({
          inventory: [],
          equipment: { "Main Hand": { ...blade, equipped: true } },
        })}
        busy={false}
        act={act}
      />,
    );
    fireEvent.click(screen.getByLabelText("Inspect equipped Bloodforged Blade"));
    expect(screen.getByText("Unequip to sell")).toBeDisabled();
    expect(screen.queryByText(/Sell · /)).not.toBeInTheDocument();
    expect(act).not.toHaveBeenCalled();
  });
});
