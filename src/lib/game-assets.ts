import cathedral from '@/assets/cathedral.webp.asset.json';
import inn from '@/assets/inn.webp.asset.json';
import logo from '@/assets/logo.webp.asset.json';
import portrait from '@/assets/portrait.webp.asset.json';
import human from '@/assets/human.webp.asset.json';
import elf from '@/assets/elf.webp.asset.json';
import vampire from '@/assets/vampire.webp.asset.json';
import spirit from '@/assets/spirit.webp.asset.json';
import warrior from '@/assets/warrior.webp.asset.json';
import necromancer from '@/assets/necromancer.webp.asset.json';
import plague from '@/assets/plague.webp.asset.json';
import assassin from '@/assets/assassin.webp.asset.json';
import hubFrame from '@/assets/reference-hub-frame.webp.asset.json';
import innFrame from '@/assets/reference-inn-frame.webp.asset.json';
import sidebarFrame from '@/assets/menu-dark/sidebar.webp.asset.json';
import creationSidebar from '@/assets/menu-dark/sidebar-creation.webp.asset.json';
import playerFrame from '@/assets/reference-player-live.webp.asset.json';
import titleFrame from '@/assets/reference-title-clean.webp.asset.json';
import nameFrame from '@/assets/reference-name-frame.webp.asset.json';
import saveFrame from '@/assets/reference-save-frame.webp.asset.json';
import bloodFrame from '@/assets/reference-blood-frame.webp.asset.json';
import portraitFrame from '@/assets/reference-portrait-frame.webp.asset.json';
import navInn from '@/assets/menu-dark/nav-inn.webp.asset.json';
import navArena from '@/assets/menu-dark/nav-arena.webp.asset.json';
import navArmory from '@/assets/menu-dark/nav-armory.webp.asset.json';
import navAlchemist from '@/assets/menu-dark/nav-alchemist.webp.asset.json';
import navStable from '@/assets/menu-dark/nav-stable.webp.asset.json';
import navDungeons from '@/assets/menu-dark/nav-dungeons.webp.asset.json';
import navCoven from '@/assets/menu-dark/nav-coven.webp.asset.json';
import navMail from '@/assets/menu-dark/nav-mail.webp.asset.json';
import navRanking from '@/assets/menu-dark/nav-ranking.webp.asset.json';
import { gearImages } from './illustrated-assets';
import innScene from '@/assets/inn-reference/inn-scene-coinkeeper.webp';
import innBlood from '@/assets/inn-reference/blood-frame-tight.png.asset.json';
import innMobile from '@/assets/inn-reference/inn-mobile.png.asset.json';
import innTitle from '@/assets/inn-reference/inn-title.png.asset.json';
export { illustratedRooms as locationArt, illustratedMonsters as monsters, characterPortrait, equipmentImage, gearImages, illustratedBorders } from './illustrated-assets';

// Preserve the export contract for game modules already loaded in an open tab.
export const equipmentArt = [gearImages['blade'], gearImages['staff'], gearImages['daggers'], gearImages['chest'], gearImages['amulet'], gearImages['potion']];
export function itemArt(stat = 'str') {
  const key = stat === 'mag' || stat === 'wis' ? 'staff'
    : stat === 'agi' || stat === 'spd' ? 'daggers'
    : stat === 'arm' || stat === 'vit' ? 'chest'
    : stat === 'res' || stat === 'lck' || stat === 'lee' ? 'amulet' : 'blade';
  return gearImages[key];
}

export const referenceArt = { hub:hubFrame.url, inn:innScene, innMobile:innMobile.url, innTitle:innTitle.url, legacyInn:innFrame.url, sidebar:sidebarFrame.url, creationSidebar:creationSidebar.url, player:playerFrame.url, title:titleFrame.url, name:nameFrame.url, save:saveFrame.url, blood:innBlood.url, legacyBlood:bloodFrame.url, portrait:portraitFrame.url };
export const referenceNavigation = [
  {name:'The Inn',image:navInn.url}, {name:'Blood Arena',image:navArena.url}, {name:'The Armory',image:navArmory.url},
  {name:'The Alchemist',image:navAlchemist.url}, {name:'The Stable',image:navStable.url}, {name:'Abyssal Catacombs',image:navDungeons.url},
  {name:'The Castle',image:navCoven.url}, {name:'Wheel of Fate',image:navCoven.url}, {name:'The Hooded One',image:navCoven.url}, {name:'The Coven',image:navCoven.url}, {name:'Mail',image:navMail.url}, {name:'Hall of Fame',image:navRanking.url},
];

export const art = { cathedral: cathedral.url, inn: inn.url, logo: logo.url, portrait: portrait.url };
export const races = [
  { name: 'Human', image: human.url, passive: '+3% mission Gold · +5% health', weakness: 'Critical hits deal 190% instead of 200%', description: 'In the face of eternal night, humanity endures.' },
  { name: 'Elf', image: elf.url, passive: '+4% dodge chance', weakness: '−5% health', description: 'Ancient blood. Unerring precision. A fading kingdom.' },
  { name: 'Spirit', image: spirit.url, passive: '+5% damage resistance', weakness: 'Deals 5% less damage', description: 'Death was not the end of your story.' },
  { name: 'Vampire', image: vampire.url, passive: 'Critical hits deal 215% · +2% life stolen', weakness: 'Takes 5% more damage', description: 'The night belongs to those who hunger.' },
] as const;
export const classes = [
  { name: 'Bloodwarrior', image: warrior.url, ability: 'Blood Cleave', description: 'Forged in blood. Unbroken in battle.', passive: '+8% physical damage · +5% maximum HP' },
  { name: 'Necromancer', image: necromancer.url, ability: 'Soul Drain', description: 'Command the dead. Consume the living.', passive: '+8% magic damage' },
  { name: 'Plague Bringer', image: plague.url, ability: 'Pestilence', description: 'Masters of toxins and virulent plagues.', passive: '+8% damage against afflicted enemies' },
  { name: 'Shadow Assassin', image: assassin.url, ability: 'Shadow Execution', description: 'A whisper in the dark. A blade at your throat.', passive: '+5% critical chance · +5% dodge chance' },
] as const;