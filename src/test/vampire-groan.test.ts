import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/game-audio", () => ({ playVampireGroan: vi.fn(() => true) }));

import { playVampireGroan } from "@/lib/game-audio";
import { groanChance, groanCooldownMs, groanReady, maybeVampireGroan } from "@/lib/vampire-groan";

const groan = vi.mocked(playVampireGroan);

beforeEach(() => {
  localStorage.clear();
  groan.mockClear();
  groan.mockReturnValue(true);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("vampire groans", () => {
  it("groans at most once every five minutes for the same keeper", () => {
    const start = 1_000_000;
    expect(maybeVampireGroan("The Armory", start, 0)).toBe(true);
    expect(groan).toHaveBeenCalledTimes(1);
    expect(maybeVampireGroan("The Armory", start + 60_000, 0)).toBe(false);
    expect(maybeVampireGroan("The Armory", start + groanCooldownMs, 0)).toBe(true);
    expect(groan).toHaveBeenCalledTimes(2);
  });

  it("stays silent when the moment is not right", () => {
    expect(maybeVampireGroan("The Inn", 2_000_000, groanChance + 0.2)).toBe(false);
    expect(groan).not.toHaveBeenCalled();
    expect(groanReady("The Inn", 2_000_000)).toBe(true);
  });

  it("keeps the cooldown free when nothing could be heard", () => {
    groan.mockReturnValueOnce(false);
    expect(maybeVampireGroan("The Stable", 3_000_000, 0)).toBe(false);
    expect(groanReady("The Stable", 3_000_000)).toBe(true);
  });
});
