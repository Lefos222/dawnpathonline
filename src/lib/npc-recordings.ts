import { innMedia } from './inn-media';
export const npcRecordings: Record<string, { url: string; line: string }> = {
  'The Inn': { url: innMedia.innkeeperVoice, line: 'A warm hearth, a cold blade. Which will it be tonight?' },
  'The Coinkeeper': { url: innMedia.coinkeeperVoice, line: 'The moon takes its share. Shall we see what remains of yours?' },
  'The Armory': { url: innMedia.weaponsmithVoice, line: 'Steel does not care what blood runs through your veins.' },
  'The Alchemist': { url: innMedia.magicVoice, line: 'Every relic has a price. Some prices are written in blood.' },
};
