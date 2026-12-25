import { npcRecording } from './npc-recordings';
import sfxClick from '@/assets/sfx/click.mp3.asset.json';
import attackWarrior from '@/assets/sfx/attack-bloodwarrior.mp3.asset.json';
import attackNecromancer from '@/assets/sfx/attack-necromancer.mp3.asset.json';
import attackPlague from '@/assets/sfx/attack-plague-bringer.mp3.asset.json';
import attackAssassin from '@/assets/sfx/attack-shadow-assassin.mp3.asset.json';
import attackMageKnight from '@/assets/sfx/attack-mageknight.mp3.asset.json';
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
import sfxGatherWood from '@/assets/sfx/gather-wood.mp3.asset.json';
import sfxGatherStone from '@/assets/sfx/gather-stone.mp3.asset.json';
import sfxGatherGold from '@/assets/sfx/gather-gold.mp3.asset.json';
import sfxWolfHowl from '@/assets/sfx/wolf-howl.mp3.asset.json';
import sfxPotion from '@/assets/sfx/potion.mp3.asset.json';
import ambientTrack from '@/assets/crafted/ambient.mp3.asset.json';
import legendTrack from '@/assets/crafted/legend-online-ambient.mp3.asset.json';
import innRoom from '@/assets/room-sounds/hearth.mp3.asset.json';
import castleRoom from '@/assets/room-sounds/courtyard.mp3.asset.json';
import cryptRoom from '@/assets/room-sounds/dripping-cave.mp3.asset.json';
import rainRoom from '@/assets/room-sounds/rain.mp3.asset.json';
export const ambientTracks = [{id:'legend',name:'Legend Online — Background Music',url:legendTrack.url},{id:'original',name:'Dawn Path — Original Ambient',url:ambientTrack.url}] as const;
let selectedTrack: string = 'legend';
type EnvironmentSound = 'fire' | 'wind' | 'cave' | 'rain';
type AudioLevels = { audio: boolean; voices?: boolean; master: number; music: number; effects: number; fire?: number; wind?: number; cave?: number; rain?: number };
let context: AudioContext | undefined;
let music: HTMLAudioElement | undefined;
const roomPlayers = new Map<EnvironmentSound, HTMLAudioElement>();
let currentRoom: string | undefined;
const environmentUrls: Record<EnvironmentSound, string> = { fire: innRoom.url, wind: castleRoom.url, cave: cryptRoom.url, rain: rainRoom.url };
const roomSounds: Record<string, Partial<Record<EnvironmentSound, number>>> = {
  'The Dawn Path': { fire: 0.6, wind: 0.5 }, 'Blood Oaths': { fire: 0.7, rain: 0.4 }, 'Talents': { cave: 0.6, fire: 0.6 },
  'The Inn': { fire: 1 }, 'The Stable': { wind: 1 },
  'The Castle': { wind: 1, rain: 0.5 }, 'Blood Arena': { wind: 1 },
  'Hall of Fame': { wind: 1 }, 'Mail': { wind: 0.6, rain: 0.5 },
  'The Armory': { fire: 1, wind: 0.4 }, 'Inventory': { wind: 1 },
  'The Alchemist': { fire: 1 }, 'The Gemwright': { cave: 1 },
  'The Sanctum': { cave: 1, fire: 0.4 }, 'Wheel of Fate': { wind: 1 },
  'Cathedral': { cave: 0.6, rain: 0.6 }, 'Abyssal Catacombs': { cave: 1 },
  'The Hooded One': { cave: 1 }, 'The Coven': { cave: 0.6, fire: 0.5 },
};
function syncRoomSound() {
  const mix = currentRoom ? roomSounds[currentRoom] : undefined;
  roomPlayers.forEach((audio, kind) => {
    audio.volume = Math.max(0, Math.min(1, levels.master * levels.effects / 10000 * ((levels[kind] ?? 100) / 100) * (mix?.[kind] ?? 0) * 0.3));
    if (!levels.audio || audio.volume <= 0 || document.visibilityState === 'hidden') audio.pause();
    else if (unlocked) void audio.play().catch(() => { /* Retry on interaction. */ });
  });
}
/** One player per environmental effect; room changes discard every obsolete layer. */
export function setRoomAmbience(location: string | undefined) {
  if (location === currentRoom) return;
  currentRoom = location;
  const mix = location ? roomSounds[location] : undefined;
  roomPlayers.forEach((audio, kind) => {
    if (!mix?.[kind]) { audio.pause(); audio.removeAttribute('src'); audio.load(); roomPlayers.delete(kind); }
  });
  (Object.keys(environmentUrls) as EnvironmentSound[]).forEach(kind => {
    if (!mix?.[kind] || roomPlayers.has(kind)) return;
    const audio = new Audio(environmentUrls[kind]);
    audio.loop = true;
    audio.preload = 'auto';
    roomPlayers.set(kind, audio);
  });
  syncRoomSound();
}
let unlocked = false;
let npcAudio: HTMLAudioElement | undefined;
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
  document.addEventListener('visibilitychange', syncRoomSound);
  syncMusic();
}
function unlockAudio() { unlocked = true; syncMusic(); syncRoomSound(); preloadSounds(); }
export function stopAmbientMusic() {
  document.removeEventListener('pointerdown', unlockAudio);
  document.removeEventListener('keydown', unlockAudio);
  document.removeEventListener('visibilitychange', syncRoomSound);
  setRoomAmbience(undefined);
  stopNpcVoice();
  music?.pause();
  music = undefined;
  unlocked = false;
}
export function setAudioLevels(next: AudioLevels) {
  levels = next;
  if (npcAudio) {
    npcAudio.volume = Math.max(0, Math.min(1, levels.master * levels.effects / 10000));
    if (!levels.audio || levels.voices === false || levels.effects <= 0) stopNpcVoice();
  }
  syncMusic();
  syncRoomSound();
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
export type GameSound = 'click' | 'hover' | 'drag' | 'drop' | 'navigate' | 'inventory' | 'victory' | 'defeat' | 'reward' | 'purchase' | 'loot' | 'levelup' | 'error' | 'hit' | 'battle' | 'potion' | 'unlock' | 'gatherWood' | 'gatherStone' | 'gatherGold' | 'wolfHowl' | 'attackWarrior' | 'attackNecromancer' | 'attackPlague' | 'attackAssassin' | 'attackMageKnight';
/** Recorded effect files; every game sound plays one of these instead of a generated tone. */
const soundUrls: Record<GameSound, string> = { click: sfxClick.url, hover: sfxHover.url, drag: sfxDrag.url, drop: sfxDrop.url, navigate: sfxNavigate.url, inventory: sfxInventory.url, victory: sfxVictory.url, defeat: sfxDefeat.url, reward: sfxReward.url, purchase: sfxPurchase.url, loot: sfxLoot.url, levelup: sfxLevelup.url, error: sfxError.url, hit: sfxHit.url, battle: sfxBattle.url, potion: sfxPotion.url, unlock: sfxLevelup.url, gatherWood: sfxGatherWood.url, gatherStone: sfxGatherStone.url, gatherGold: sfxGatherGold.url, wolfHowl: sfxWolfHowl.url, attackWarrior: attackWarrior.url, attackNecromancer: attackNecromancer.url, attackPlague: attackPlague.url, attackAssassin: attackAssassin.url, attackMageKnight: attackMageKnight.url };
const classAttackSounds: Record<string, GameSound> = { Bloodwarrior: 'attackWarrior', Necromancer: 'attackNecromancer', 'Plague Bringer': 'attackPlague', 'Shadow Assassin': 'attackAssassin', MageKnight: 'attackMageKnight' };
export function playClassAttack(className: string) { playGameSound(classAttackSounds[className] ?? 'hit'); }
/** Quiet cursor ticks sit under the louder event sounds. */
const soundTrim: Partial<Record<GameSound, number>> = { hover: 0.3, click: 0.55, drag: 0.5, drop: 0.6, navigate: 0.7, inventory: 0.8, hit: 0.7, wolfHowl: 0.5 };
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

/** One recorded NPC voice at a time, using the existing sound preferences. */
export function stopNpcVoice() { npcAudio?.pause(); npcAudio = undefined; }
export function playNpcVoice(npc: string, turn = 0) {
  const recording = npcRecording(npc, turn);
  if (!recording || !unlocked || !levels.audio || levels.voices === false || levels.effects <= 0 || levels.master <= 0) return;
  stopNpcVoice();
  const audio = new Audio(recording.url);
  npcAudio = audio;
  audio.volume = Math.max(0, Math.min(1, levels.master * levels.effects / 10000));
  audio.onended = () => { if (npcAudio === audio) npcAudio = undefined; };
  void audio.play().catch(() => { if (npcAudio === audio) npcAudio = undefined; });
}

/** A distant wolf howls now and then while the game is open: once every fifteen minutes, only while the tab is visible. */
export const wolfHowlMinutes = 15;
export function scheduleWolfHowls() {
  const timer = setInterval(() => { if (document.visibilityState === 'visible') playGameSound('wolfHowl'); }, wolfHowlMinutes * 60000);
  return () => clearInterval(timer);
}
