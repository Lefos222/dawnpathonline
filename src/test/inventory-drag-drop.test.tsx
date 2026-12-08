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

const worn: GameItem = { ...blade, id: "i2", name: "Old Blade", level: 3, bonus: 4, equipped: true, sell: 60 };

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

function transfer() {
  const store = new Map<string, string>();
  return {
    effectAllowed: "all",
    dropEffect: "none",
    setData: (type: string, value: string) => store.set(type, value),
    getData: (type: string) => store.get(type) ?? "",
  } as unknown as DataTransfer;
}

describe("moving gear by drag and drop", () => {
  it("drags a backpack piece onto its slot", () => {
    const act = vi.fn();
    render(<EquipmentInventory character={character()} busy={false} act={act} />);
    const data = transfer();
    fireEvent.dragStart(screen.getByLabelText("Inspect Bloodforged Blade"), { dataTransfer: data });
    const slot = screen.getByLabelText("Equip Main Hand");
    fireEvent.dragOver(slot, { dataTransfer: data });
    fireEvent.drop(slot, { dataTransfer: data });
    expect(act).toHaveBeenCalledWith("equip", { id: "i1", target: "Main Hand" });
  });

  it("drops a picked piece onto its slot with a second tap", () => {
    const act = vi.fn();
    render(<EquipmentInventory character={character()} busy={false} act={act} />);
    fireEvent.click(screen.getByLabelText("Inspect Bloodforged Blade"));
    expect(screen.getByText(/Tap the Main Hand slot to wear Bloodforged Blade/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Equip Main Hand"));
    expect(act).toHaveBeenCalledWith("equip", { id: "i1", target: "Main Hand" });
  });

  it("drags a worn piece back onto the backpack to unequip it", () => {
    const act = vi.fn();
    const { container } = render(<EquipmentInventory character={character({ inventory: [], equipment: { "Main Hand": worn } })} busy={false} act={act} />);
    const data = transfer();
    fireEvent.dragStart(screen.getByLabelText("Inspect equipped Old Blade"), { dataTransfer: data });
    const grid = container.querySelector(".vault-grid");
    if (!grid) throw new Error("backpack grid missing");
    fireEvent.dragOver(grid, { dataTransfer: data });
    fireEvent.drop(grid, { dataTransfer: data });
    expect(act).toHaveBeenCalledWith("equip", { id: "i2" });
  });

  it("keeps the pictures from being dragged out of the page", () => {
    render(<EquipmentInventory character={character()} busy={false} act={vi.fn()} />);
    const picture = screen.getByAltText("Bloodforged Blade");
    expect(picture).toHaveAttribute("draggable", "false");
  });
});
