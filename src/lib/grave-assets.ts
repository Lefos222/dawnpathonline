import iconInn from '@/assets/grave-digger/icon-inn.webp.asset.json';
import iconArena from '@/assets/grave-digger/icon-arena.webp.asset.json';
import iconArmory from '@/assets/grave-digger/icon-armory.webp.asset.json';
import iconAlchemist from '@/assets/grave-digger/icon-alchemist.webp.asset.json';
import iconStable from '@/assets/grave-digger/icon-stable.webp.asset.json';
import iconCatacombs from '@/assets/grave-digger/icon-catacombs.webp.asset.json';
import iconCastle from '@/assets/grave-digger/icon-castle.webp.asset.json';
import iconWheel from '@/assets/grave-digger/icon-wheel.webp.asset.json';
import iconHooded from '@/assets/grave-digger/icon-hooded.webp.asset.json';
import iconGrave from '@/assets/grave-digger/icon-grave.webp.asset.json';
import iconCoven from '@/assets/grave-digger/icon-coven.webp.asset.json';
import iconMail from '@/assets/grave-digger/icon-mail.webp.asset.json';
import iconFame from '@/assets/grave-digger/icon-fame.webp.asset.json';
import iconInventory from '@/assets/grave-digger/icon-inventory.webp.asset.json';
import iconSettings from '@/assets/grave-digger/icon-settings.webp.asset.json';
import iconCathedral from '@/assets/grave-digger/icon-cathedral.webp.asset.json';
import buildHeart from '@/assets/grave-digger/build-heart.webp.asset.json';
import buildWell from '@/assets/grave-digger/build-well.webp.asset.json';
import buildPit from '@/assets/grave-digger/build-pit.webp.asset.json';
import buildHut from '@/assets/grave-digger/build-hut.webp.asset.json';
import buildAltar from '@/assets/grave-digger/build-altar.webp.asset.json';
import buildCell from '@/assets/grave-digger/build-cell.webp.asset.json';
import room from '@/assets/grave-digger/room.webp.asset.json';
import type { GraveBuilding } from './grave-rules';

/** Painted menu icons, one per destination. */
export const menuIcons: Record<string, string> = {
  'The Inn': iconInn.url,
  'Blood Arena': iconArena.url,
  'The Armory': iconArmory.url,
  'The Alchemist': iconAlchemist.url,
  'The Stable': iconStable.url,
  'Abyssal Catacombs': iconCatacombs.url,
  'The Castle': iconCastle.url,
  'Wheel of Fate': iconWheel.url,
  'The Hooded One': iconHooded.url,
  'The Grave Digger': iconGrave.url,
  'The Coven': iconCoven.url,
  'Mail': iconMail.url,
  'Hall of Fame': iconFame.url,
  'Inventory': iconInventory.url,
  'Settings': iconSettings.url,
  'Cathedral': iconCathedral.url,
};
export const graveArt: Record<GraveBuilding, string> = { heart: buildHeart.url, well: buildWell.url, pit: buildPit.url, hut: buildHut.url, altar: buildAltar.url, cell: buildCell.url };
export const graveRoom = room.url;
