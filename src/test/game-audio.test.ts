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
    expect(AudioMock).toHaveBeenCalledWith(ambientTracks[1].url);
    setAmbientTrack('original');expect(track.src).toBe(ambientTracks[2].url);expect(track.load).toHaveBeenCalledTimes(1);expect(track.loop).toBe(true);expect(AudioMock).toHaveBeenCalledTimes(1);
    setAmbientTrack('legend');expect(track.src).toBe(ambientTracks[1].url);
    setAmbientTrack('nocturne');expect(track.src).toBe(ambientTracks[0].url);expect(AudioMock).toHaveBeenCalledTimes(1);
  });
});
describe('voice lines switch', () => {
  afterEach(() => { stopAmbientMusic(); vi.unstubAllGlobals(); });
  it('keeps NPC voices silent while the switch is off and plays them when on', async () => {
    const { playNpcVoice, stopNpcVoice } = await import('../lib/game-audio');
    const made: { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn> }[] = [];
    vi.stubGlobal('Audio', vi.fn(function () { const a = { src:'', loop:false, preload:'', dataset:{}, volume:0, load:vi.fn(), play:vi.fn().mockResolvedValue(undefined), pause:vi.fn(), onended:null }; made.push(a); return a; }));
    startAmbientMusic(); document.dispatchEvent(new Event('pointerdown'));
    const before = made.length;
    setAudioLevels({audio:true,voices:false,master:60,music:35,effects:60});
    playNpcVoice('The Inn');
    expect(made.length).toBe(before);
    setAudioLevels({audio:true,voices:true,master:60,music:35,effects:60});
    playNpcVoice('The Inn');
    expect(made.length).toBe(before + 1);
    setAudioLevels({audio:true,voices:false,master:60,music:35,effects:60});
    expect(made[before]!.pause).toHaveBeenCalled();
    stopNpcVoice();
  });
});
