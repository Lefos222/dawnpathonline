import ambientTrack from '@/assets/crafted/ambient.mp3.asset.json';
import legendTrack from '@/assets/crafted/legend-online-ambient.mp3.asset.json';
export const ambientTracks = [{id:'legend',name:'Legend Online — Background Music',url:legendTrack.url},{id:'original',name:'Dawn Path — Original Ambient',url:ambientTrack.url}] as const;
export type GameSoundKind = 'click' | 'reward' | 'error' | 'locked' | 'battle' | 'victory' | 'defeat' | 'levelup' | 'coin' | 'equip' | 'potion' | 'unlock';
let selectedTrack: string = 'legend';
type AudioLevels = { audio: boolean; master: number; music: number; effects: number };
let context: AudioContext | undefined;
let music: HTMLAudioElement | undefined;
let unlocked = false;
let levels: AudioLevels = { audio: true, master: 60, music: 35, effects: 60 };
function syncMusic() {
  if (!music) return;
  music.volume = Math.max(0, Math.min(1, levels.master * levels.music / 10000));
  if (!levels.audio) music.pause();
  else if (unlocked) void music.play().catch(() => { /* Retry on the next user interaction. */ });
}
export function startAmbientMusic() {
  if (music) return;
  music = new Audio((ambientTracks.find(t=>t.id===selectedTrack)??ambientTracks[0]).url);
  music.loop = true;
  music.preload = 'auto';
  music.dataset['dawnAmbient'] = 'true';
  document.addEventListener('pointerdown', unlockAudio);
  document.addEventListener('keydown', unlockAudio);
  syncMusic();
}
function unlockAudio() { unlocked = true; syncMusic(); }
export function stopAmbientMusic() {
  document.removeEventListener('pointerdown', unlockAudio);
  document.removeEventListener('keydown', unlockAudio);
  music?.pause();
  music = undefined;
  unlocked = false;
}
export function setAudioLevels(next: AudioLevels) {
  levels = next;
  syncMusic();
}
export function setAmbientTrack(id:string) {
  const track=ambientTracks.find(t=>t.id===id);
  if(!track||selectedTrack===id)return;
  selectedTrack=id;
  if(music){music.pause();music.src=track.url;music.load();syncMusic();}
}
/** A blocked or unsupported AudioContext must never interrupt a game action. */
function audioContext() {
  if (context) return context;
  try { context = new AudioContext(); } catch { context = undefined; }
  return context;
}
type ToneSpec = { hz: number; delay: number; duration: number; type: OscillatorType; gain?: number; slideTo?: number };
const soundRecipes: Record<GameSoundKind, (location: string) => ToneSpec[]> = {
  click: (location) => [{ hz: location === 'The Inn' ? 240 : 210, delay: 0, duration: 0.08, type: 'triangle', gain: 0.7, slideTo: 160 }],
  reward: () => [
    { hz: 293.66, delay: 0, duration: 0.18, type: 'sine', gain: 0.9 },
    { hz: 369.99, delay: 0.08, duration: 0.2, type: 'sine', gain: 0.9 },
    { hz: 440, delay: 0.16, duration: 0.28, type: 'triangle', gain: 1.0 },
  ],
  error: () => [
    { hz: 145, delay: 0, duration: 0.14, type: 'sawtooth', gain: 0.65, slideTo: 110 },
    { hz: 104, delay: 0.11, duration: 0.2, type: 'sawtooth', gain: 0.6, slideTo: 82 },
  ],
  locked: () => [
    { hz: 170, delay: 0, duration: 0.07, type: 'square', gain: 0.5, slideTo: 120 },
    { hz: 125, delay: 0.08, duration: 0.12, type: 'triangle', gain: 0.6, slideTo: 95 },
  ],
  battle: () => [
    { hz: 110, delay: 0, duration: 0.12, type: 'sawtooth', gain: 0.85, slideTo: 55 },
    { hz: 220, delay: 0.06, duration: 0.1, type: 'triangle', gain: 0.7, slideTo: 90 },
    { hz: 73, delay: 0.14, duration: 0.22, type: 'triangle', gain: 0.9, slideTo: 48 },
  ],
  victory: () => [
    { hz: 261.63, delay: 0, duration: 0.14, type: 'triangle', gain: 0.85 },
    { hz: 329.63, delay: 0.09, duration: 0.16, type: 'triangle', gain: 0.9 },
    { hz: 392.0, delay: 0.18, duration: 0.18, type: 'triangle', gain: 0.95 },
    { hz: 523.25, delay: 0.28, duration: 0.36, type: 'sine', gain: 1.05 },
  ],
  defeat: () => [
    { hz: 220, delay: 0, duration: 0.18, type: 'triangle', gain: 0.8, slideTo: 196 },
    { hz: 174.61, delay: 0.15, duration: 0.22, type: 'triangle', gain: 0.75, slideTo: 146.83 },
    { hz: 130.81, delay: 0.32, duration: 0.34, type: 'sine', gain: 0.8, slideTo: 98 },
  ],
  levelup: () => [
    { hz: 293.66, delay: 0, duration: 0.14, type: 'triangle', gain: 0.9 },
    { hz: 369.99, delay: 0.08, duration: 0.14, type: 'triangle', gain: 0.95 },
    { hz: 440.0, delay: 0.16, duration: 0.18, type: 'triangle', gain: 1.0 },
    { hz: 587.33, delay: 0.24, duration: 0.38, type: 'sine', gain: 1.15 },
    { hz: 880.0, delay: 0.32, duration: 0.35, type: 'sine', gain: 0.6 },
  ],
  unlock: () => [
    { hz: 196.0, delay: 0, duration: 0.16, type: 'triangle', gain: 0.9 },
    { hz: 293.66, delay: 0.1, duration: 0.16, type: 'triangle', gain: 0.95 },
    { hz: 392.0, delay: 0.2, duration: 0.2, type: 'sine', gain: 1.0 },
    { hz: 587.33, delay: 0.3, duration: 0.42, type: 'sine', gain: 1.1 },
  ],
  coin: () => [
    { hz: 987.77, delay: 0, duration: 0.08, type: 'sine', gain: 0.75 },
    { hz: 1318.51, delay: 0.06, duration: 0.2, type: 'sine', gain: 0.85 },
  ],
  equip: () => [
    { hz: 320, delay: 0, duration: 0.07, type: 'triangle', gain: 0.8, slideTo: 480 },
    { hz: 620, delay: 0.06, duration: 0.11, type: 'sine', gain: 0.65, slideTo: 520 },
  ],
  potion: () => [
    { hz: 360, delay: 0, duration: 0.1, type: 'sine', gain: 0.75, slideTo: 540 },
    { hz: 480, delay: 0.09, duration: 0.12, type: 'sine', gain: 0.8, slideTo: 720 },
    { hz: 640, delay: 0.18, duration: 0.18, type: 'triangle', gain: 0.65, slideTo: 860 },
  ],
};
export function playGameSound(kind: GameSoundKind, location = 'The Inn') {
  if (!levels.audio) return;
  const audio = audioContext();
  if (!audio) return;
  void audio.resume().catch(() => {});
  const peak = Math.max(0.0002, (levels.master * levels.effects) / 90000);
  for (const tone of soundRecipes[kind](location)) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + tone.delay;
    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.hz, start);
    if (tone.slideTo) oscillator.frequency.exponentialRampToValueAtTime(tone.slideTo, start + tone.duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak * (tone.gain ?? 1), start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + tone.duration + 0.03);
  }
}
