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
import sfxEquip from '@/assets/sfx/equip.mp3.asset.json';
import sfxCoins from '@/assets/sfx/coins.mp3.asset.json';
import sfxTrain from '@/assets/sfx/train.mp3.asset.json';
import sfxQuest from '@/assets/sfx/quest.mp3.asset.json';
import sfxCancel from '@/assets/sfx/cancel.mp3.asset.json';
import sfxBlood from '@/assets/sfx/blood.mp3.asset.json';
import sfxJackpot from '@/assets/sfx/jackpot.mp3.asset.json';
import sfxLose from '@/assets/sfx/lose.mp3.asset.json';
import sfxMail from '@/assets/sfx/mail.mp3.asset.json';
import sfxPage from '@/assets/sfx/page.mp3.asset.json';
import sfxBell from '@/assets/sfx/bell.mp3.asset.json';
import sfxDrink from '@/assets/sfx/drink.mp3.asset.json';
import sfxMiss from '@/assets/sfx/miss.mp3.asset.json';
import sfxHurt from '@/assets/sfx/hurt.mp3.asset.json';
import sfxDoor from '@/assets/sfx/door.mp3.asset.json';
import sfxGong from '@/assets/sfx/gong.mp3.asset.json';
import sfxAnvil from '@/assets/sfx/anvil.mp3.asset.json';
import sfxBubbles from '@/assets/sfx/bubbles.mp3.asset.json';
import sfxHooves from '@/assets/sfx/hooves.mp3.asset.json';
import sfxDrip from '@/assets/sfx/drip.mp3.asset.json';
import sfxChat from '@/assets/sfx/chat.mp3.asset.json';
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
export type GameSound = 'click' | 'hover' | 'drag' | 'drop' | 'navigate' | 'inventory' | 'victory' | 'defeat' | 'reward' | 'purchase' | 'loot' | 'levelup' | 'error' | 'hit' | 'battle' | 'potion' | 'unlock' | 'equip' | 'coins' | 'train' | 'quest' | 'cancel' | 'blood' | 'jackpot' | 'lose' | 'mail' | 'page' | 'bell' | 'drink' | 'miss' | 'hurt' | 'door' | 'gong' | 'anvil' | 'bubbles' | 'hooves' | 'drip' | 'chat';
/** Recorded effect files; every game sound plays one of these instead of a generated tone. */
const soundUrls: Record<GameSound, string> = { click: sfxClick.url, hover: sfxHover.url, drag: sfxDrag.url, drop: sfxDrop.url, navigate: sfxNavigate.url, inventory: sfxInventory.url, victory: sfxVictory.url, defeat: sfxDefeat.url, reward: sfxReward.url, purchase: sfxPurchase.url, loot: sfxLoot.url, levelup: sfxLevelup.url, error: sfxError.url, hit: sfxHit.url, battle: sfxBattle.url, potion: sfxPotion.url, unlock: sfxLevelup.url, equip: sfxEquip.url, coins: sfxCoins.url, train: sfxTrain.url, quest: sfxQuest.url, cancel: sfxCancel.url, blood: sfxBlood.url, jackpot: sfxJackpot.url, lose: sfxLose.url, mail: sfxMail.url, page: sfxPage.url, bell: sfxBell.url, drink: sfxDrink.url, miss: sfxMiss.url, hurt: sfxHurt.url, door: sfxDoor.url, gong: sfxGong.url, anvil: sfxAnvil.url, bubbles: sfxBubbles.url, hooves: sfxHooves.url, drip: sfxDrip.url, chat: sfxChat.url };
/** Quiet cursor ticks sit under the louder event sounds. */
const soundTrim: Partial<Record<GameSound, number>> = { hover: 0.3, click: 0.55, drag: 0.5, drop: 0.6, navigate: 0.7, inventory: 0.8, hit: 0.7, page: 0.45, chat: 0.6, miss: 0.7, hurt: 0.8, equip: 0.8, bell: 0.7, gong: 0.75, drip: 0.7, door: 0.7, hooves: 0.75, bubbles: 0.7, anvil: 0.7 };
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

/** Each room greets the player with its own sound instead of the plain travel sound. */
const roomSounds: Record<string, GameSound> = { 'Inventory': 'inventory', 'The Inn': 'door', 'Blood Arena': 'gong', 'The Armory': 'anvil', 'The Alchemist': 'bubbles', 'The Stable': 'hooves', 'Abyssal Catacombs': 'drip', 'The Coven': 'bell', 'Cathedral': 'bell', 'Mail': 'mail', 'Hall of Fame': 'train' };
export function roomSound(location: string): GameSound { return roomSounds[location] ?? 'navigate'; }
const actionSounds: Record<string, GameSound> = { potionbuy: 'potion', potionuse: 'drink', gearbuy: 'purchase', buy: 'purchase', magicbuy: 'purchase', mount: 'purchase', equip: 'equip', sell: 'coins', attribute: 'train', point: 'train', mission: 'quest', hunt: 'quest', watch: 'quest', cancel: 'cancel', refill: 'blood', refresh: 'page', mailsend: 'mail', mailread: 'page', maildelete: 'page', guildcreate: 'bell', guildjoin: 'bell', guildupgrade: 'bell', guildleave: 'cancel', create: 'bell' };
/** The sound for a finished game action; a Gold guess is told apart by whether Gold went up. */
export function actionSound(action: string, goldDelta = 0): GameSound | undefined {
  if (action === 'gamble') return goldDelta > 0 ? 'jackpot' : 'lose';
  return actionSounds[action];
}
