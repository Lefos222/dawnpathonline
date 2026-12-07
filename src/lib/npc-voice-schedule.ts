import { npcRecordings } from './npc-recordings';

export const NPC_VOICE_INTERVAL_MS = 10 * 60 * 1000;
/** A beat after walking in, so the door sound does not cover the greeting. */
export const NPC_VOICE_LEAD_MS = 1500;
const lastSpoke = new Map<string, number>();
export const resetNpcVoiceMemory = () => lastSpoke.clear();

/**
 * Each keeper speaks at most once every ten minutes: on entering their room when
 * they have been quiet that long, then every ten minutes while you stay. Leaving
 * cancels what is pending, and coming straight back does not make them repeat.
 * The Inn's Bone Dealer follows the Innkeeper so the two never overlap.
 */
export function scheduleNpcVoices(location: string, speak: (npc: string) => void) {
  if (!npcRecordings[location]?.length) return () => {};
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const plan = (npc: string, lead: number) => {
    const quietFor = Date.now() - (lastSpoke.get(npc) ?? -NPC_VOICE_INTERVAL_MS);
    const wait = Math.max(0, NPC_VOICE_INTERVAL_MS - quietFor) + lead;
    const timer = setTimeout(() => { timers.delete(timer); lastSpoke.set(npc, Date.now() - lead); speak(npc); plan(npc, lead); }, wait);
    timers.add(timer);
  };
  plan(location, NPC_VOICE_LEAD_MS);
  if (location === 'The Inn') plan('The Coinkeeper', NPC_VOICE_LEAD_MS + 12000);
  return () => { for (const timer of timers) clearTimeout(timer); timers.clear(); };
}
