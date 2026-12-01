import ambientTrack from '@/assets/crafted/ambient.mp3.asset.json';
import legendTrack from '@/assets/crafted/legend-online-ambient.mp3.asset.json';
export const ambientTracks = [{id:'legend',name:'Legend Online — Background Music',url:legendTrack.url},{id:'original',name:'Dawn Path — Original Ambient',url:ambientTrack.url}] as const;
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
export type GameSound = 'click' | 'reward' | 'error' | 'battle' | 'levelup' | 'purchase' | 'loot' | 'unlock' | 'defeat';
export function playGameSound(kind: GameSound, location = 'The Inn') {
  if (!levels.audio) return;
  const audio = audioContext();
  if (!audio) return;
  void audio.resume().catch(() => {});
  const frequencies = kind==='reward' ? [261.63,329.63,392]
    : kind==='levelup' ? [261.63,329.63,392,523.25,659.25]
    : kind==='unlock' ? [392,523.25,659.25,783.99]
    : kind==='purchase' ? [440,587.33]
    : kind==='loot' ? [523.25,659.25,880]
    : kind==='defeat' ? [130.81,98,73.42]
    : kind==='error' ? [110,92]
    : kind==='battle' ? [82,164,55] : [location==='The Inn' ? 220 : 196];
  frequencies.forEach((hz,i)=>{
    const oscillator=audio.createOscillator(); const gain=audio.createGain(); const start=audio.currentTime+i*.09;
    oscillator.type=kind==='battle'||kind==='levelup'||kind==='unlock'||kind==='loot'?'triangle':'sine'; oscillator.frequency.setValueAtTime(hz,start); gain.gain.setValueAtTime(0,start); gain.gain.linearRampToValueAtTime(levels.master*levels.effects/120000,start+.008); gain.gain.exponentialRampToValueAtTime(.0001,start+.25); oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(start);oscillator.stop(start+.28);
  });
}
