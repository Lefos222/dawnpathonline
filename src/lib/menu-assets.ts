import { gemArt } from './arcane-assets';
import { dawnIcons } from './dawn-path-assets';
import iconInn from '@/assets/menu-icons/icon-inn.webp.asset.json';
import iconArena from '@/assets/menu-icons/icon-arena.webp.asset.json';
import iconArmory from '@/assets/menu-icons/icon-armory.webp.asset.json';
import iconAlchemist from '@/assets/menu-icons/icon-alchemist.webp.asset.json';
import iconStable from '@/assets/menu-icons/icon-stable.webp.asset.json';
import iconCatacombs from '@/assets/menu-icons/icon-catacombs.webp.asset.json';
import iconCastle from '@/assets/menu-icons/icon-castle.webp.asset.json';
import iconWheel from '@/assets/menu-icons/icon-wheel.webp.asset.json';
import iconHooded from '@/assets/menu-icons/icon-hooded.webp.asset.json';
import iconCoven from '@/assets/menu-icons/icon-coven.webp.asset.json';
import iconMail from '@/assets/menu-icons/icon-mail.webp.asset.json';
import iconFame from '@/assets/menu-icons/icon-fame.webp.asset.json';
import iconInventory from '@/assets/menu-icons/icon-inventory.webp.asset.json';
import iconSettings from '@/assets/menu-icons/icon-settings.webp.asset.json';
import iconCathedral from '@/assets/menu-icons/icon-cathedral.webp.asset.json';

/** Painted menu icons, one per destination. */
export const menuIcons: Record<string, string> = {
  'The Inn': iconInn.url,
  'The Dawn Path': dawnIcons.path,
  'Blood Oaths': dawnIcons.oaths,
  'Talents': dawnIcons.talents,
  'Blood Arena': iconArena.url,
  'The Armory': iconArmory.url,
  'The Alchemist': iconAlchemist.url,
  'The Stable': iconStable.url,
  'Abyssal Catacombs': iconCatacombs.url,
  'The Castle': iconCastle.url,
  'Wheel of Fate': iconWheel.url,
  'The Hooded One': iconHooded.url,
  'The Gemwright': gemArt['ruby'] ?? iconHooded.url,
  'The Coven': iconCoven.url,
  'Mail': iconMail.url,
  'Hall of Fame': iconFame.url,
  'Inventory': iconInventory.url,
  'Settings': iconSettings.url,
  'Cathedral': iconCathedral.url,
};
