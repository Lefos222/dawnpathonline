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
import sidebarFrame from '@/assets/reference-stone-sidebar-clean.webp.asset.json';
import creationSidebar from '@/assets/reference-stone-sidebar.webp.asset.json';
import playerFrame from '@/assets/reference-player-live.webp.asset.json';
import titleFrame from '@/assets/reference-title-clean.webp.asset.json';
import nameFrame from '@/assets/reference-name-frame.webp.asset.json';
import saveFrame from '@/assets/reference-save-frame.webp.asset.json';
import bloodFrame from '@/assets/reference-blood-frame.webp.asset.json';
import portraitFrame from '@/assets/reference-portrait-frame.webp.asset.json';
import navInn from '@/assets/reference-nav-inn.webp.asset.json';
import navArena from '@/assets/reference-nav-arena.webp.asset.json';
import navArmory from '@/assets/reference-nav-armory.webp.asset.json';
import navAlchemist from '@/assets/reference-nav-alchemist.webp.asset.json';
import navStable from '@/assets/reference-nav-stable.webp.asset.json';
import navDungeons from '@/assets/reference-nav-dungeons.webp.asset.json';
import navCoven from '@/assets/reference-nav-coven.webp.asset.json';
import navMail from '@/assets/reference-nav-mail.webp.asset.json';
import navRanking from '@/assets/reference-nav-ranking.webp.asset.json';
import magicShop from '@/assets/magic-shop.jpg';
import weaponShop from '@/assets/weapon-shop.jpg';
import sanctum from '@/assets/locations/sanctum.jpg';
import arena from '@/assets/locations/arena.jpg';
import stable from '@/assets/locations/stable.jpg';
import catacombs from '@/assets/locations/catacombs.jpg';
import coven from '@/assets/locations/coven.jpg';
import library from '@/assets/locations/library.jpg';
import graveKnight from '@/assets/monsters/grave-knight.jpg';
import ghoul from '@/assets/monsters/ghoul.jpg';
import spider from '@/assets/monsters/spider.jpg';
import plagueMonster from '@/assets/monsters/plague.jpg';
import wraith from '@/assets/monsters/wraith.jpg';
import demon from '@/assets/monsters/demon.jpg';
import blade from '@/assets/equipment/blade.jpg';
import staff from '@/assets/equipment/staff.jpg';
import daggers from '@/assets/equipment/daggers.jpg';
import armor from '@/assets/equipment/armor.jpg';
import amulet from '@/assets/equipment/amulet.jpg';
import potion from '@/assets/equipment/potion.jpg';

export const locationArt:Record<string,string>={'The Armory':weaponShop,'The Alchemist':magicShop,'The Sanctum':sanctum,'Inventory':sanctum,'Blood Arena':arena,'Night Watch':arena,'The Stable':stable,'Abyssal Catacombs':catacombs,'The Coven':coven,'Mail':library,'Hall of Fame':library};
export const monsters=[{name:'Grave Knight',image:graveKnight},{name:'Ravenous Ghoul',image:ghoul},{name:'Widow of the Crypt',image:spider},{name:'Plague Abomination',image:plagueMonster},{name:'Hollow Wraith',image:wraith},{name:'Crimson Demon',image:demon}];
export const equipmentArt=[blade,staff,daggers,armor,amulet,potion];
export function itemArt(stat='str'){return stat==='mag'||stat==='wis'?staff:stat==='agi'||stat==='spd'?daggers:stat==='arm'||stat==='vit'?armor:stat==='res'||stat==='lck'||stat==='lee'?amulet:blade;}

export const referenceArt = { hub:hubFrame.url, inn:innFrame.url, sidebar:sidebarFrame.url, creationSidebar:creationSidebar.url, player:playerFrame.url, title:titleFrame.url, name:nameFrame.url, save:saveFrame.url, blood:bloodFrame.url, portrait:portraitFrame.url };
export const referenceNavigation = [
  {name:'The Inn',image:navInn.url}, {name:'Blood Arena',image:navArena.url}, {name:'The Armory',image:navArmory.url},
  {name:'The Alchemist',image:navAlchemist.url}, {name:'The Stable',image:navStable.url}, {name:'Abyssal Catacombs',image:navDungeons.url},
  {name:'The Coven',image:navCoven.url}, {name:'Mail',image:navMail.url}, {name:'Hall of Fame',image:navRanking.url},
];

export const art = { cathedral: cathedral.url, inn: inn.url, logo: logo.url, portrait: portrait.url };
export const races = [
  { name: 'Human', image: human.url, passive: '+3% mission Gold', description: 'In the face of eternal night, humanity endures.' },
  { name: 'Elf', image: elf.url, passive: '+3% dodge effectiveness', description: 'Ancient blood. Unerring precision. A fading kingdom.' },
  { name: 'Spirit', image: spirit.url, passive: '+3% magic resistance', description: 'Death was not the end of your story.' },
  { name: 'Vampire', image: vampire.url, passive: '+3% critical damage', description: 'The night belongs to those who hunger.' },
] as const;
export const classes = [
  { name: 'Bloodwarrior', image: warrior.url, ability: 'Blood Cleave', description: 'Forged in blood. Unbroken in battle.', passive: '+8% physical damage · +5% maximum HP' },
  { name: 'Necromancer', image: necromancer.url, ability: 'Soul Drain', description: 'Command the dead. Consume the living.', passive: '+8% magic damage' },
  { name: 'Plague Bringer', image: plague.url, ability: 'Pestilence', description: 'Masters of toxins and virulent plagues.', passive: '+8% damage against afflicted enemies' },
  { name: 'Shadow Assassin', image: assassin.url, ability: 'Shadow Execution', description: 'A whisper in the dark. A blade at your throat.', passive: '+5% critical chance · +5% dodge chance' },
] as const;