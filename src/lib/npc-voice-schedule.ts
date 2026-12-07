export const NPC_VOICE_INTERVAL_MS = 10 * 60 * 1000;
/** Only the current room speaks; the Inn's two keepers take turns without overlap. */
export function scheduleNpcVoices(location: string, speak: (npc: string) => void) {
  if (!['The Inn', 'The Armory', 'The Alchemist', 'The Castle', 'The Stable', 'Blood Arena', 'Abyssal Catacombs'].includes(location)) return () => {};
  let second: ReturnType<typeof setTimeout> | undefined;
  const interval = setInterval(() => {
    speak(location);
    if (location === 'The Inn') second = setTimeout(() => speak('The Coinkeeper'), 12000);
  }, NPC_VOICE_INTERVAL_MS);
  return () => { clearInterval(interval); if (second !== undefined) clearTimeout(second); };
}
