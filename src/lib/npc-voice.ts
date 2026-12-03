import { voiceAudible, voiceGain } from './game-audio';
import { npcVoiceFor } from './npc-lines';

/** A keeper speaks at most once every five minutes, and never two at once. */
export const npcVoiceCooldownMs = 5 * 60 * 1000;
const storageKey = 'dawn-npc-voice';

type VoiceProfile = { pitch: number; rate: number };

// Low, slow and close to the ear: the keepers should sound undead, not helpful.
const profiles: Record<string, VoiceProfile> = {
  'The Inn': { pitch: 0.85, rate: 0.92 },
  'The Armory': { pitch: 0.5, rate: 0.8 },
  'The Alchemist': { pitch: 1.4, rate: 0.86 },
  'The Stable': { pitch: 0.7, rate: 0.95 },
  'Abyssal Catacombs': { pitch: 0.4, rate: 0.76 },
  'The Coven': { pitch: 0.45, rate: 0.78 },
  'Blood Arena': { pitch: 0.6, rate: 0.9 },
};
const defaultProfile: VoiceProfile = { pitch: 0.65, rate: 0.88 };

// Prefer a low, English narrator when the browser offers one; otherwise use whatever it has.
const preferredVoices = [
  'Google UK English Male',
  'Daniel',
  'Arthur',
  'Microsoft George',
  'Microsoft Ryan',
  'Oliver',
];

function spokenAt(): Record<string, number> {
  if (typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function remember(location: string, at: number) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...spokenAt(), [location]: at }));
  } catch {
    /* Storage may be blocked; the cooldown then only holds for this visit. */
  }
}

export function npcVoiceReady(location: string, now = Date.now()) {
  return now - (spokenAt()[location] ?? 0) >= npcVoiceCooldownMs;
}

function pickVoice(speech: SpeechSynthesis) {
  const voices = speech.getVoices().filter((voice) => voice.lang?.toLowerCase().startsWith('en'));
  for (const name of preferredVoices) {
    const match = voices.find((voice) => voice.name.includes(name));
    if (match) return match;
  }
  return voices[0];
}

/** Speaks one line for a keeper. Returns false when muted, cooling down or unsupported. */
export function speakNpcLine(location: string, text: string, now = Date.now()) {
  if (typeof window === 'undefined' || !voiceAudible() || !npcVoiceReady(location, now)) return false;
  const speech = window.speechSynthesis;
  if (!speech || typeof SpeechSynthesisUtterance === 'undefined') return false;
  const profile = profiles[location] ?? defaultProfile;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(speech);
  if (voice) utterance.voice = voice;
  utterance.pitch = profile.pitch;
  utterance.rate = profile.rate;
  utterance.volume = voiceGain();
  speech.cancel();
  speech.speak(utterance);
  remember(location, now);
  return true;
}

const nextLine: Record<string, number> = {};

/** A keeper's rotating greeting, for pressing them without opening their counter. */
export function speakNpcGreeting(location: string) {
  const { lines } = npcVoiceFor(location);
  const index = nextLine[location] ?? 0;
  nextLine[location] = index + 1;
  return speakNpcLine(location, lines[index % lines.length] ?? '');
}
