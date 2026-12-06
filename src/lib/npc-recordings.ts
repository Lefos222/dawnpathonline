import innkeeper from '@/assets/inn-update/innkeeper.mp3.asset.json';
import coinkeeper from '@/assets/inn-update/coinkeeper.mp3.asset.json';
import weaponsmith from '@/assets/inn-update/weaponsmith.mp3.asset.json';
import magicShop from '@/assets/inn-update/magic_shop.mp3.asset.json';
export const npcRecordings: Record<string, { url: string; line: string }> = {
  'The Inn': { url: innkeeper.url, line: 'A warm hearth, a cold blade. Which will it be tonight?' },
  'The Coinkeeper': { url: coinkeeper.url, line: 'The moon takes its share. Shall we see what remains of yours?' },
  'The Armory': { url: weaponsmith.url, line: 'Steel does not care what blood runs through your veins.' },
  'The Alchemist': { url: magicShop.url, line: 'Every relic has a price. Some prices are written in blood.' },
};
