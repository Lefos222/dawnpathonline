import { vampireKeeper } from './vampire-keeper-media';
import dealer1 from '@/assets/voices/dealer-1.mp3.asset.json';
import dealer2 from '@/assets/voices/dealer-2.mp3.asset.json';
import doctor1 from '@/assets/voices/doctor-1.mp3.asset.json';
import doctor2 from '@/assets/voices/doctor-2.mp3.asset.json';
import castle1 from '@/assets/voices/castle-1.mp3.asset.json';
import castle2 from '@/assets/voices/castle-2.mp3.asset.json';
import armory from '@/assets/voices/armory-1.mp3.asset.json';
import armory2 from '@/assets/voices/armory-2.mp3.asset.json';
import alchemist2 from '@/assets/voices/alchemist-2.mp3.asset.json';
import alchemist3 from '@/assets/voices/alchemist-3.mp3.asset.json';
import stable from '@/assets/voices/stable-1.mp3.asset.json';
import arena from '@/assets/voices/arena-1.mp3.asset.json';
import catacombs from '@/assets/voices/catacombs-1.mp3.asset.json';
import coven from '@/assets/voices/coven-1.mp3.asset.json';
import mail from '@/assets/voices/mail-1.mp3.asset.json';
import fame from '@/assets/voices/fame-1.mp3.asset.json';
export type NpcRecording = { url: string; line: string };
/** Spoken quotes, keyed by room or by the Inn figure who says them. */
export const npcRecordings: Record<string, NpcRecording[]> = {
  'The Inn': [
    { url: vampireKeeper.voice1, line: 'Ahh, fresh blood walks in… Sit, sit. I have work for those with an appetite.' },
    { url: vampireKeeper.voice2, line: 'Mmm, a fine vintage. Bring me back a contract done, and I will pour you one.' },
  ],
  'The Coinkeeper': [
    { url: dealer1.url, line: 'Three cups. One coin. Feeling lucky, mortal?' },
    { url: dealer2.url, line: 'The dead never cheat… much.' },
  ],
  'Doctor Mortifex': [
    { url: doctor1.url, line: 'Step right up! Spin the Wheel of Fate!' },
    { url: doctor2.url, line: 'Fortune favours the bold… and devours the foolish.' },
  ],
  'Wheel of Fate': [
    { url: doctor1.url, line: 'Step right up! Spin the Wheel of Fate!' },
    { url: doctor2.url, line: 'Fortune favours the bold… and devours the foolish.' },
  ],
  'The Coven': [{ url: coven.url, line: 'Blood binds us… ambition divides us.' }],
  'Mail': [{ url: mail.url, line: 'The ravens carry every secret… yours included.' }],
  'Hall of Fame': [{ url: fame.url, line: 'Names fade… deeds remain.' }],
  'The Castle': [
    { url: castle1.url, line: 'Brick by brick, my liege. Even eternity is built one stone at a time.' },
    { url: castle2.url, line: 'The quarry sings tonight. Shall we raise the walls?' },
  ],
  'The Armory': [{ url: armory.url, line: 'Steel does not care what blood runs through your veins.' }, { url: armory2.url, line: 'Bring me gold… and I shall give the darkness something to fear.' }],
  'The Alchemist': [{ url: alchemist2.url, line: 'Every relic has a price, darling… some prices are written in blood.' }, { url: alchemist3.url, line: 'Power can be distilled… wisdom cannot.' }],
  'The Stable': [{ url: stable.url, line: 'These beasts fear neither graves nor the dawn.' }],
  'Blood Arena': [{ url: arena.url, line: 'Your rivals are flesh and blood. Let their names be remembered.' }],
  'Abyssal Catacombs': [{ url: catacombs.url, line: 'The deeper you go, the louder the dead become.' }],
};
export const npcRecording = (npc: string, turn = 0): NpcRecording | undefined => { const all = npcRecordings[npc]; return all?.length ? all[((turn % all.length) + all.length) % all.length] : undefined; };
