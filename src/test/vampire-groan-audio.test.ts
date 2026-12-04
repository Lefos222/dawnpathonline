import { afterEach, describe, expect, it, vi } from "vitest";
import { playVampireGroan, setAudioLevels } from "@/lib/game-audio";

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
});

class FakeNode {
  connect<T>(target: T) {
    return target;
  }
}
class FakeOscillator extends FakeNode {
  type = "sine";
  frequency = param();
  start = vi.fn();
  stop = vi.fn();
}
class FakeGain extends FakeNode {
  gain = param();
}
class FakeFilter extends FakeNode {
  type = "";
  frequency = param();
  Q = param();
}
class FakeBufferSource extends FakeNode {
  buffer: unknown = null;
  start = vi.fn();
  stop = vi.fn();
}

const oscillators: FakeOscillator[] = [];

class FakeAudioContext {
  currentTime = 0;
  sampleRate = 100;
  destination = new FakeNode();
  createGain() {
    return new FakeGain();
  }
  createOscillator() {
    const oscillator = new FakeOscillator();
    oscillators.push(oscillator);
    return oscillator;
  }
  createBiquadFilter() {
    return new FakeFilter();
  }
  createBufferSource() {
    return new FakeBufferSource();
  }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  resume() {
    return Promise.resolve();
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("vampire groan sound", () => {
  it("builds and starts a short hiss over a low growl", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    oscillators.length = 0;
    setAudioLevels({ audio: true, master: 60, music: 35, effects: 60 });
    expect(playVampireGroan()).toBe(true);
    expect(oscillators.length).toBe(2);
    for (const oscillator of oscillators) expect(oscillator.start).toHaveBeenCalled();
    // The growl stays low and drops briefly; it must not glide like a held voice.
    expect(oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(78, 0);
    expect(oscillators[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(46, 0.85);
  });

  it("stays quiet while audio is switched off", () => {
    setAudioLevels({ audio: false, master: 60, music: 35, effects: 60 });
    expect(playVampireGroan()).toBe(false);
  });
});
