import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setAudioLevels } from "@/lib/game-audio";
import { npcVoiceCooldownMs, npcVoiceReady, speakNpcLine } from "@/lib/npc-voice";

const speak = vi.fn();
const cancel = vi.fn();

class Utterance {
  text: string;
  pitch = 1;
  rate = 1;
  volume = 1;
  voice: unknown;
  constructor(text: string) {
    this.text = text;
  }
}

beforeEach(() => {
  localStorage.clear();
  speak.mockClear();
  cancel.mockClear();
  setAudioLevels({ audio: true, master: 60, music: 35, effects: 60 });
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: { speak, cancel, getVoices: () => [{ name: "Daniel", lang: "en-GB" }] },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("keeper voices", () => {
  it("speaks once per five minutes for the same keeper", () => {
    const start = 1_000_000;
    expect(speakNpcLine("The Armory", "Steel does not care.", start)).toBe(true);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speakNpcLine("The Armory", "Steel does not care.", start + 60_000)).toBe(false);
    expect(speakNpcLine("The Armory", "Steel does not care.", start + npcVoiceCooldownMs)).toBe(
      true,
    );
  });

  it("gives the Graveforger a low, slow voice and cuts the previous line", () => {
    speakNpcLine("The Armory", "Steel.", 1_000_000);
    const utterance = speak.mock.calls[0]?.[0] as Utterance;
    expect(utterance.pitch).toBeLessThan(0.6);
    expect(utterance.rate).toBeLessThan(0.9);
    expect(cancel).toHaveBeenCalled();
  });

  it("stays silent while the player has audio switched off", () => {
    setAudioLevels({ audio: false, master: 60, music: 35, effects: 60 });
    expect(speakNpcLine("The Alchemist", "Every relic has a price.", 1_000_000)).toBe(false);
    expect(speak).not.toHaveBeenCalled();
    expect(npcVoiceReady("The Alchemist", 1_000_000)).toBe(true);
  });
});
