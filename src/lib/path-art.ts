import j1 from '@/assets/quests/journey-1.webp.asset.json';
import j2 from '@/assets/quests/journey-2.webp.asset.json';
import j3 from '@/assets/quests/journey-3.webp.asset.json';
import j4 from '@/assets/quests/journey-4.webp.asset.json';
import map from '@/assets/catacomb-map/map.webp.asset.json';
import ring from '@/assets/catacomb-map/ring.webp.asset.json';
import seal from '@/assets/catacomb-map/seal.webp.asset.json';
import lock from '@/assets/catacomb-map/lock.webp.asset.json';
import wilds from '@/assets/duel-v4/wilds.webp.asset.json';
import crypt from '@/assets/duel-v4/crypt.webp.asset.json';
import arena from '@/assets/duel-v4/arena.webp.asset.json';
import arch from '@/assets/duel-v4/arch.webp.asset.json';
import bar from '@/assets/duel-v4/bar.webp.asset.json';
import emblem from '@/assets/duel-v4/emblem.webp.asset.json';
/** Four travel paintings shown while a quest is underway. */
export const journeyArt = [j1.url, j2.url, j3.url, j4.url];
/** The same quest always shows the same painting, so it does not flicker between renders. */
export const journeyFor = (name: string) => { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return journeyArt[h % journeyArt.length]!; };
export const catacombMapArt = { map: map.url, ring: ring.url, seal: seal.url, lock: lock.url };
export const duelArt = { wilds: wilds.url, crypt: crypt.url, arena: arena.url, arch: arch.url, bar: bar.url, emblem: emblem.url };
