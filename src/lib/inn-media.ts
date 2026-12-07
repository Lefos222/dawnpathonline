import inn from '@/assets/inn-update/inn-werewolf.webp.asset.json';
import toilet from '@/assets/inn-update/toilet-icon.png.asset.json';
import coinkeeper from '@/assets/inn-update/coinkeeper-icon.png.asset.json';
import innkeeperVoice from '@/assets/inn-update/innkeeper.mp3.asset.json';
import coinkeeperVoice from '@/assets/inn-update/coinkeeper.mp3.asset.json';
import weaponsmithVoice from '@/assets/inn-update/weaponsmith.mp3.asset.json';
import magicVoice from '@/assets/inn-update/magic_shop.mp3.asset.json';
/** These assets belong to the source artwork project, not the game's host.
 * Preserve the generated pointers and resolve them against their owning host.
 */
const sourceOrigin = 'https://id-preview--1951ede9-2970-481f-9a67-ef0d33b74233.lovable.app';
// Only the path travels: the owning host is authoritative even when a preview build
// has already rewritten the manifest URL to the game's own origin.
const hosted = (asset: { url: string }) => new URL(new URL(asset.url, sourceOrigin).pathname, sourceOrigin).href;
export const innMedia = {
  scene: hosted(inn), toilet: hosted(toilet), coinkeeper: hosted(coinkeeper),
  innkeeperVoice: hosted(innkeeperVoice), coinkeeperVoice: hosted(coinkeeperVoice),
  weaponsmithVoice: hosted(weaponsmithVoice), magicVoice: hosted(magicVoice),
};
