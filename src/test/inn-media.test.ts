import { describe, expect, it } from 'vitest';
import { innMedia } from '@/lib/inn-media';
import { referenceArt } from '@/lib/game-assets';
import { npcRecordings } from '@/lib/npc-recordings';
describe('cross-project Inn media', () => {
  it('loads the same supplied room on desktop and phone from its owning host', () => {
    expect(referenceArt.inn).toBe(innMedia.scene);
    expect(referenceArt.innMobile).toBe(innMedia.scene);
    expect(new URL(innMedia.scene).origin).toBe('https://id-preview--1951ede9-2970-481f-9a67-ef0d33b74233.lovable.app');
  });
  it('keeps all new icons and voice recordings off the game-relative asset path', () => {
    expect(Object.values(innMedia)).toHaveLength(7);
    for (const url of Object.values(innMedia)) {
      expect(new URL(url).origin).toBe('https://id-preview--1951ede9-2970-481f-9a67-ef0d33b74233.lovable.app');
      expect(new URL(url).pathname.startsWith('/__l5e/assets-v1/')).toBe(true);
    }
    expect(npcRecordings['The Inn']?.url).toBe(innMedia.innkeeperVoice);
    expect(npcRecordings['The Coinkeeper']?.url).toBe(innMedia.coinkeeperVoice);
    expect(npcRecordings['The Armory']?.url).toBe(innMedia.weaponsmithVoice);
    expect(npcRecordings['The Alchemist']?.url).toBe(innMedia.magicVoice);
  });
});
