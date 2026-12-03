import { voiceAudible, voiceGain } from './game-audio';
import { npcVoiceFor } from './npc-lines';

/** A keeper speaks at most once every five minutes, and never two at once. */
export const npcVoiceCooldownMs = 5 * 60 * 1000;
const storageKey = 'dawn-npc-voice';

type VoiceProfile = { pitch: number; rate: number; voice: 'male' | 'female' };

// Every keeper is a vampire: far below a human voice, slow, and never the smooth narrator tone.
const profiles: Record<string, VoiceProfile> = {
  'The Inn': { pitch: 0.34, rate: 0.84, voice: 'male' },
  'The Armory': { pitch: 0.14, rate: 0.72, voice: 'male' },
  'The Alchemist': { pitch: 0.5, rate: 0.78, voice: 'female' },
  'The Stable': { pitch: 0.24, rate: 0.9, voice: 'male' },
  'Abyssal Catacombs': { pitch: 0.08, rate: 0.66, voice: 'male' },
  'The Coven': { pitch: 0.18, rate: 0.7, voice: 'male' },
  'Blood Arena': { pitch: 0.3, rate: 0.86, voice: 'male' },
};
const defaultProfile: VoiceProfile = { pitch: 0.25, rate: 0.8, voice: 'male' };

// The polished screen-reader voices are what a keeper must not sound like, so they come last.
const maleVoices = [
  'Microsoft Guy',
  'Microsoft Mark',
  'Alex',
  'Fred',
  'Daniel',
  'Google UK English Male',
  'Arthur',
];
const femaleVoices = [
  'Microsoft Zira',
  'Samantha',
  'Karen',
  'Moira',
  'Victoria',
  'Google UK English Female',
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

function pickVoice(speech: SpeechSynthesis, gender: 'male' | 'female') {
  const voices = speech.getVoices().filter((voice) => voice.lang?.toLowerCase().startsWith('en'));
  for (const name of gender === 'female' ? femaleVoices : maleVoices) {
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
  const voice = pickVoice(speech, profile.voice);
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
