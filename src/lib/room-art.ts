import { arcaneArt } from './arcane-assets';
import { dawnRooms } from './dawn-path-assets';
import innWide from '@/assets/inn-remake/hall-wide.webp.asset.json';
import innTall from '@/assets/inn-remake/hall-tall.webp.asset.json';
import wheel from '@/assets/rooms-v3/wheel.webp.asset.json';
import armory from '@/assets/rooms-v3/armory.webp.asset.json';
import magic from '@/assets/rooms-v3/magic.webp.asset.json';
import catacombs from '@/assets/rooms-v3/catacombs.webp.asset.json';
import arena from '@/assets/rooms-v3/arena.webp.asset.json';
import stable from '@/assets/rooms-v3/stable.webp.asset.json';
import coven from '@/assets/rooms-v3/coven.webp.asset.json';
import mail from '@/assets/rooms-v3/mail.webp.asset.json';
import hooded from '@/assets/hooded/room.webp.asset.json';
import fame from '@/assets/rooms-v3/fame.webp.asset.json';
/** The Inn is painted twice: a wide hall for desktop and an upright one for phones. The Bone Dealer sits at a far table in both. */
export const innHall = { wide: innWide.url, tall: innTall.url };
export const wheelRoom = wheel.url;
/** Repainted rooms; these replace the older scenery wherever a room is listed. */
export const repaintedRooms: Record<string, string> = { 'The Armory': armory.url, 'The Alchemist': magic.url, 'Abyssal Catacombs': catacombs.url, 'Blood Arena': arena.url, 'The Stable': stable.url, 'The Coven': coven.url, 'Mail': mail.url, 'Hall of Fame': fame.url, 'The Hooded One': hooded.url, 'The Gemwright': arcaneArt.gemwright, 'The Dawn Path': dawnRooms.path, 'Blood Oaths': dawnRooms.oaths, 'Talents': dawnRooms.talents };
/** Rooms whose keeper is painted into the right of the scene and answers when pressed. */
export const paintedKeepers = ['The Armory', 'The Alchemist', 'Abyssal Catacombs', 'The Stable'];
