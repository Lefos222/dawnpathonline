import armory from '@/assets/illustrated/rooms/armory.webp';
import magic from '@/assets/illustrated/rooms/magic.webp';
import stable from '@/assets/illustrated/rooms/stable.webp';
import arena from '@/assets/illustrated/rooms/arena.webp';
import catacombs from '@/assets/illustrated/rooms/catacombs.webp';
import sanctum from '@/assets/illustrated/rooms/sanctum.webp';
import inventory from '@/assets/illustrated/rooms/inventory.webp';
import coven from '@/assets/illustrated/rooms/coven.webp';
import mail from '@/assets/illustrated/rooms/mail.webp';
import ranking from '@/assets/illustrated/rooms/ranking.webp';
import scout from '@/assets/illustrated/monsters/scout.webp';
import wraith from '@/assets/illustrated/monsters/wraith.webp';
import raider from '@/assets/illustrated/monsters/raider.webp';
import ghoul from '@/assets/illustrated/monsters/ghoul.webp';
import knight from '@/assets/illustrated/monsters/knight.webp';
import demon from '@/assets/illustrated/monsters/demon.webp';
import blade from '@/assets/illustrated/gear/blade.webp';
import staff from '@/assets/illustrated/gear/staff.webp';
import scythe from '@/assets/illustrated/gear/scythe.webp';
import daggers from '@/assets/illustrated/gear/daggers.webp';
import helmet from '@/assets/illustrated/gear/helmet.webp';
import chest from '@/assets/illustrated/gear/chest.webp';
import gloves from '@/assets/illustrated/gear/gloves.webp';
import boots from '@/assets/illustrated/gear/boots.webp';
import cloak from '@/assets/illustrated/gear/cloak.webp';
import ring from '@/assets/illustrated/gear/ring.webp';
import amulet from '@/assets/illustrated/gear/amulet.webp';
import relic from '@/assets/illustrated/gear/relic.webp';
import mare from '@/assets/illustrated/gear/mare.webp';
import wolf from '@/assets/illustrated/gear/wolf.webp';
import gargoyle from '@/assets/illustrated/gear/gargoyle.webp';
import nightmare from '@/assets/illustrated/gear/nightmare.webp';
import talisman from '@/assets/illustrated/gear/talisman.webp';
import potion from '@/assets/illustrated/gear/potion.webp';
import warriorMale from '@/assets/illustrated/portraits/supplied-warrior-male.webp.asset.json';
import necroMale from '@/assets/illustrated/portraits/supplied-necro-male.webp.asset.json';
import plagueMale from '@/assets/illustrated/portraits/supplied-plague-male.webp.asset.json';
import assassinMale from '@/assets/illustrated/portraits/supplied-assassin-male.webp.asset.json';
import assassinFemale from '@/assets/illustrated/portraits/supplied-assassin-female.webp.asset.json';
import warriorFemale from '@/assets/illustrated/portraits/warrior-female.webp';
import necroFemale from '@/assets/illustrated/portraits/necro-female.webp';
import plagueFemale from '@/assets/illustrated/portraits/plague-female.webp';
import sceneBorder from '@/assets/illustrated/scene-ornament.png.asset.json';
import portraitBorder from '@/assets/illustrated/portrait-ornament.png.asset.json';
import type { GameItem } from './game-rules';
import { polishedRooms, classGearArt, extraEnemies } from './polished-assets';
import { cleanMalePortraits, veteranGearArt } from './crafted-assets';
import { adventureRooms } from './adventure-assets';
import { varietyGearArt } from './battle-refresh-assets';
import { newMonsters } from './inn-expansion-assets';
import { tavernGearArt } from './tavern-assets';
import { forgeGearArt } from './forge-assets';
import { relicGearArt } from './relic-assets';
import { novaGearArt } from './nova-assets';
import { grimGearArt } from './grim-assets';
import { duskGearArt } from './dusk-assets';
import { eclipseGearArt } from './eclipse-assets';
import { runeGearArt } from './rune-assets';
import { legionGearArt } from './legion-assets';
import { hordeGearArt } from './horde-assets';
import { arcaneGearArt } from './arcane-assets';
import { dawnRelicArt } from './dawn-path-assets';
import mageknightMale from '@/assets/opening/mageknight-male.webp.asset.json';
import mageknightFemale from '@/assets/opening/mageknight-female.webp.asset.json';
import { nightMonsters } from './monsters-v3';

export const illustratedRooms:Record<string,string>={'The Armory':armory,'The Alchemist':magic,'The Stable':stable,'Blood Arena':arena,'Abyssal Catacombs':catacombs,'The Sanctum':sanctum,'Inventory':inventory,'The Coven':coven,'Mail':mail,'Hall of Fame':ranking,...polishedRooms,...adventureRooms};
export const illustratedBorders={scene:sceneBorder.url,portrait:portraitBorder.url};
export const illustratedMonsters=[{name:'Inquisition Scout',image:scout},{name:'Crypt Wraith',image:wraith},{name:'Vampire Raider',image:raider},{name:'Plague Ghoul',image:ghoul},{name:'Grave Knight',image:knight},{name:'Abyssal Demon',image:demon},...extraEnemies,...newMonsters,...nightMonsters];
export const gearImages:Record<string,string>={...dawnRelicArt,blade,staff,scythe,daggers,helmet,chest,gloves,boots,cloak,ring,amulet,relic,talisman,potion,mare,wolf,gargoyle,nightmare,...classGearArt,...varietyGearArt,...tavernGearArt,...forgeGearArt,...relicGearArt,...novaGearArt,...grimGearArt,...duskGearArt,...eclipseGearArt,...runeGearArt,...legionGearArt,...hordeGearArt,...arcaneGearArt};
const portraits:Record<string,{Male:string;Female:string}>={
 'Bloodwarrior':{Male:warriorMale.url,Female:warriorFemale},'Necromancer':{Male:necroMale.url,Female:necroFemale},
 'Plague Bringer':{Male:plagueMale.url,Female:plagueFemale},'Shadow Assassin':{Male:assassinMale.url,Female:assassinFemale.url},
 'MageKnight':{Male:mageknightMale.url,Female:mageknightFemale.url},
};
export function characterPortrait(chosenClass:string,gender:string){const pair=portraits[chosenClass];return (gender==='Male'?(cleanMalePortraits[chosenClass]??pair?.Male):pair?.Female)??assassinFemale.url;}
export function equipmentImage(item:Pick<GameItem,'slot'|'stat'|'name'|'art'> & {tier?:number}){
 if(item.art&&((item.tier??0)>0||/^(Adept|Elder|Sovereign) /.test(item.name))&&veteranGearArt[item.art])return veteranGearArt[item.art];
 if(item.art&&gearImages[item.art])return gearImages[item.art];
 const slotArt:Record<string,string>={'Head':helmet,'Chest':chest,'Gloves':gloves,'Boots':boots,'Cloak':cloak,'Ring':ring,'Amulet':amulet,'Talisman':talisman,'Off-Hand / Relic':relic};
 return slotArt[item.slot]??(item.stat==='mag'?staff:item.stat==='wis'?scythe:item.stat==='agi'?daggers:blade);
}