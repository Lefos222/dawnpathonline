import { afterEach, describe, expect, it, vi } from 'vitest';
import { ambientTracks, setAmbientTrack, setAudioLevels, startAmbientMusic, stopAmbientMusic } from '../lib/game-audio';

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
});
describe('game sounds', () => {
  it('gives each room its own arrival sound and falls back to the travel sound', async () => {
    const { roomSound } = await import('../lib/game-audio');
    expect(roomSound('Inventory')).toBe('inventory');
    expect(roomSound('Blood Arena')).toBe('gong');
    expect(roomSound('The Armory')).toBe('anvil');
    expect(roomSound('Somewhere unknown')).toBe('navigate');
  });
  it('tells a won Gold guess from a lost one and maps actions to their sounds', async () => {
    const { actionSound } = await import('../lib/game-audio');
    expect(actionSound('gamble', 50)).toBe('jackpot');
    expect(actionSound('gamble', -50)).toBe('lose');
    expect(actionSound('sell')).toBe('coins');
    expect(actionSound('equip')).toBe('equip');
    expect(actionSound('state')).toBeUndefined();
  });
});
