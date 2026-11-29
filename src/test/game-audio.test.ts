import { afterEach, describe, expect, it, vi } from 'vitest';
import { setAudioLevels, startAmbientMusic, stopAmbientMusic } from '../lib/game-audio';

describe('ambient playback', () => {
  afterEach(() => { stopAmbientMusic(); vi.unstubAllGlobals(); });
  it('uses one looping track across starts and supports mute and resume', () => {
    const track = { loop:false, preload:'', dataset:{}, volume:0, play:vi.fn().mockResolvedValue(undefined), pause:vi.fn() };
    const AudioMock = vi.fn(function () { return track; });
    vi.stubGlobal('Audio', AudioMock);
    setAudioLevels({audio:true,master:60,music:35,effects:60});
    startAmbientMusic(); startAmbientMusic();
    expect(AudioMock).toHaveBeenCalledTimes(1);
    expect(track.loop).toBe(true);
    expect(track.play).not.toHaveBeenCalled();
    document.dispatchEvent(new Event('pointerdown'));
    expect(track.play).toHaveBeenCalledTimes(1);
    expect(track.volume).toBeCloseTo(0.21);
    setAudioLevels({audio:false,master:60,music:35,effects:60});
    expect(track.pause).toHaveBeenCalledTimes(1);
    setAudioLevels({audio:true,master:60,music:50,effects:60});
    expect(track.play).toHaveBeenCalledTimes(2);
    expect(track.volume).toBeCloseTo(0.3);
  });
});