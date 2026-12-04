import sfxClick from '@/assets/sfx/click.mp3.asset.json';
import sfxHover from '@/assets/sfx/hover.mp3.asset.json';
import sfxDrag from '@/assets/sfx/drag.mp3.asset.json';
import sfxDrop from '@/assets/sfx/drop.mp3.asset.json';
import sfxNavigate from '@/assets/sfx/navigate.mp3.asset.json';
import sfxInventory from '@/assets/sfx/inventory.mp3.asset.json';
import sfxVictory from '@/assets/sfx/victory.mp3.asset.json';
import sfxDefeat from '@/assets/sfx/defeat.mp3.asset.json';
import sfxReward from '@/assets/sfx/reward.mp3.asset.json';
import sfxPurchase from '@/assets/sfx/purchase.mp3.asset.json';
import sfxLoot from '@/assets/sfx/loot.mp3.asset.json';
import sfxLevelup from '@/assets/sfx/levelup.mp3.asset.json';
import sfxError from '@/assets/sfx/error.mp3.asset.json';
import sfxHit from '@/assets/sfx/hit.mp3.asset.json';
import sfxBattle from '@/assets/sfx/battle.mp3.asset.json';
import sfxPotion from '@/assets/sfx/potion.mp3.asset.json';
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
function unlockAudio() { unlocked = true; syncMusic(); preloadSounds(); }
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
export type GameSound = 'click' | 'hover' | 'drag' | 'drop' | 'navigate' | 'inventory' | 'victory' | 'defeat' | 'reward' | 'purchase' | 'loot' | 'levelup' | 'error' | 'hit' | 'battle' | 'potion' | 'unlock';
/** Recorded effect files; every game sound plays one of these instead of a generated tone. */
const soundUrls: Record<GameSound, string> = { click: sfxClick.url, hover: sfxHover.url, drag: sfxDrag.url, drop: sfxDrop.url, navigate: sfxNavigate.url, inventory: sfxInventory.url, victory: sfxVictory.url, defeat: sfxDefeat.url, reward: sfxReward.url, purchase: sfxPurchase.url, loot: sfxLoot.url, levelup: sfxLevelup.url, error: sfxError.url, hit: sfxHit.url, battle: sfxBattle.url, potion: sfxPotion.url, unlock: sfxLevelup.url };
/** Quiet cursor ticks sit under the louder event sounds. */
const soundTrim: Partial<Record<GameSound, number>> = { hover: 0.3, click: 0.55, drag: 0.5, drop: 0.6, navigate: 0.7, inventory: 0.8, hit: 0.7 };
const buffers = new Map<GameSound, AudioBuffer>();
const pending = new Map<GameSound, Promise<AudioBuffer | undefined>>();
function loadSound(kind: GameSound, audio: AudioContext) {
  let job = pending.get(kind);
  if (!job) {
    job = fetch(soundUrls[kind]).then(r => r.arrayBuffer()).then(data => audio.decodeAudioData(data)).then(buffer => { buffers.set(kind, buffer); return buffer; }).catch(() => { pending.delete(kind); return undefined; });
    pending.set(kind, job);
  }
  return job;
}
function preloadSounds() {
  const audio = audioContext();
  if (!audio) return;
  void audio.resume().catch(() => {});
  (Object.keys(soundUrls) as GameSound[]).forEach(kind => { void loadSound(kind, audio); });
}
function playBuffer(audio: AudioContext, buffer: AudioBuffer, kind: GameSound) {
  const source = audio.createBufferSource(); const gain = audio.createGain();
  source.buffer = buffer;
  gain.gain.value = Math.max(0, Math.min(1, levels.master * levels.effects / 10000 * 1.6 * (soundTrim[kind] ?? 1)));
  source.connect(gain); gain.connect(audio.destination); source.start();
}
export function playGameSound(kind: GameSound, _location?: string) {
  if (!levels.audio || levels.effects <= 0) return;
  const audio = audioContext();
  if (!audio) return;
  void audio.resume().catch(() => {});
  const ready = buffers.get(kind);
  if (ready) { playBuffer(audio, ready, kind); return; }
  // Short cursor ticks are skipped while loading; a late tick would land on the wrong moment.
  const late = kind !== 'hover' && kind !== 'click';
  void loadSound(kind, audio).then(buffer => { if (buffer && late && levels.audio) playBuffer(audio, buffer, kind); });
}
/**
 * A keeper's warning: a dry hiss over a short, fast-chopped low growl.
 * It is shaped to sound like an undead creature — no held human breath or gliding moan.
 * There is no recorded groan file, so it is shaped live from the same master/effects mix.
 */
export function playVampireGroan() {
  if (!levels.audio || levels.effects <= 0) return false;
  const audio = audioContext();
  if (!audio) return false;
  void audio.resume().catch(() => {});
  const now = audio.currentTime;
  const length = 0.85;
  const master = audio.createGain();
  master.gain.value = Math.max(0, Math.min(1, levels.master * levels.effects / 10000 * 1.2));
  master.connect(audio.destination);

  // Hiss: a tight band of noise rising and cutting off, like air through fangs.
  const hiss = audio.createBufferSource();
  const frames = Math.floor(audio.sampleRate * length);
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  hiss.buffer = buffer;
  const hissFilter = audio.createBiquadFilter();
  hissFilter.type = 'bandpass';
  hissFilter.frequency.setValueAtTime(1400, now);
  hissFilter.frequency.linearRampToValueAtTime(3200, now + length * 0.7);
  hissFilter.Q.value = 1.4;
  const hissGain = audio.createGain();
  hissGain.gain.setValueAtTime(0.0001, now);
  hissGain.gain.linearRampToValueAtTime(0.2, now + 0.05);
  hissGain.gain.exponentialRampToValueAtTime(0.001, now + length);
  hiss.connect(hissFilter).connect(hissGain).connect(master);

  // Growl: a low saw chopped by a fast tremolo, so it rasps instead of holding a note.
  const growl = audio.createOscillator();
  growl.type = 'sawtooth';
  growl.frequency.setValueAtTime(78, now);
  growl.frequency.exponentialRampToValueAtTime(46, now + length);
  const growlGain = audio.createGain();
  growlGain.gain.setValueAtTime(0.0001, now);
  growlGain.gain.linearRampToValueAtTime(0.3, now + 0.08);
  growlGain.gain.exponentialRampToValueAtTime(0.001, now + length);
  const growlFilter = audio.createBiquadFilter();
  growlFilter.type = 'lowpass';
  growlFilter.frequency.value = 420;
  growlFilter.Q.value = 2;
  growl.connect(growlGain).connect(growlFilter).connect(master);

  const rasp = audio.createOscillator();
  rasp.type = 'square';
  rasp.frequency.value = 31;
  const raspGain = audio.createGain();
  raspGain.gain.value = 0.22;
  rasp.connect(raspGain).connect(growlGain.gain);

  hiss.start(now); hiss.stop(now + length);
  growl.start(now); growl.stop(now + length);
  rasp.start(now); rasp.stop(now + length);
  return true;
}
