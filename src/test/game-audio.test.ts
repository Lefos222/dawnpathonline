import { afterEach, describe, expect, it, vi } from 'vitest';
import { ambientTracks, playGameSound, setAmbientTrack, setAudioLevels, startAmbientMusic, stopAmbientMusic } from '../lib/game-audio';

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
  it('switches between the supplied music and original track without creating overlapping players',()=>{
    const track={src:'',loop:false,preload:'',dataset:{},volume:0,load:vi.fn(),play:vi.fn().mockResolvedValue(undefined),pause:vi.fn()};
    const AudioMock=vi.fn(function(){return track;});vi.stubGlobal('Audio',AudioMock);
    setAmbientTrack('legend');startAmbientMusic();document.dispatchEvent(new Event('pointerdown'));
    expect(AudioMock).toHaveBeenCalledWith(ambientTracks[0].url);
    setAmbientTrack('original');expect(track.src).toBe(ambientTracks[1].url);expect(track.load).toHaveBeenCalledTimes(1);expect(track.loop).toBe(true);expect(AudioMock).toHaveBeenCalledTimes(1);
    setAmbientTrack('legend');expect(track.src).toBe(ambientTracks[0].url);
  });
  it('plays synthesized sound effects for levelup, coin, equip, potion, locked, victory, and unlock without throwing', () => {
    const osc = { type: 'sine', frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    const gain = { gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() };
    const ctx = { currentTime: 0, destination: {}, resume: vi.fn().mockResolvedValue(undefined), createOscillator: vi.fn(() => osc), createGain: vi.fn(() => gain) };
    vi.stubGlobal('AudioContext', vi.fn(function () { return ctx; }));
    setAudioLevels({ audio: true, master: 60, music: 35, effects: 60 });
    for (const kind of ['click','reward','error','locked','battle','victory','defeat','levelup','coin','equip','potion','unlock'] as const) {
      expect(() => playGameSound(kind, 'The Inn')).not.toThrow();
    }
    expect(ctx.createOscillator).toHaveBeenCalled();
  });
});
