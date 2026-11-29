import ambientTrack from '@/assets/crafted/ambient.mp3.asset.json';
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
  music = new Audio(ambientTrack.url);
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
export function playGameSound(kind: 'click' | 'reward' | 'error' | 'battle', location = 'The Inn') {
  if (!levels.audio) return;
  context ??= new AudioContext();
  void context.resume();
  const frequencies = kind==='reward' ? [261.63,329.63,392] : kind==='error' ? [110,92] : kind==='battle' ? [82,164,55] : [location==='The Inn' ? 220 : 196];
  frequencies.forEach((hz,i)=>{
    if (!context) return;
    const oscillator=context.createOscillator(); const gain=context.createGain(); const start=context.currentTime+i*.09;
    oscillator.type=kind==='battle'?'triangle':'sine'; oscillator.frequency.setValueAtTime(hz,start); gain.gain.setValueAtTime(0,start); gain.gain.linearRampToValueAtTime(levels.master*levels.effects/120000,start+.008); gain.gain.exponentialRampToValueAtTime(.0001,start+.25); oscillator.connect(gain);gain.connect(context.destination);oscillator.start(start);oscillator.stop(start+.28);
  });
}