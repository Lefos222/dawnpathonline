import type { CatalogItem } from './game-rules';

/** Append-only additions (catalog IDs 356-655): thirty sets of ten pieces, one per slot. Existing IDs must never move, and `gear_catalog` holds the same rows. Artwork is borrowed from an earlier piece worn in the same slot. */
const themes=['Ashen','Bonecarved','Cinderborn','Dreadwrought','Emberveil','Frostbitten','Gallowsworn','Hollowed','Ironbound','Jadefang','Kingsbane','Lichborne','Moonlit','Nightshade','Oathbroken','Palecrown','Quicksilver','Ravenmark','Stormcalled','Thornwoven','Umbral','Voidtouched','Witchfire','Wraithsilk','Bloodmoon','Gravewarden','Starfallen','Duskwarden','Cryptborn','Dawnforged'];
const slots:[string,string[],string[]][]=[
 ['Main Hand',['Greatsword','Warstaff','Reaper Scythe'],['str','mag','agi','wis','pen']],
 ['Head',['Warhelm','Cowl','Crown'],['arm','res','wis','mag','vit']],
 ['Chest',['Hauberk','Robes','Breastplate'],['vit','arm','res','str']],
 ['Gloves',['Grips','Handwraps','Vambraces'],['pre','str','agi','pen','lee']],
 ['Boots',['Treads','Sabatons','Striders'],['spd','agi','lck','vit']],
 ['Off-Hand / Relic',['Bulwark','Grimoire','Lantern'],['arm','res','mag','wis','str']],
 ['Amulet',['Pendant','Locket','Choker'],['lee','vit','mag','wis','lck']],
 ['Ring',['Band','Seal','Loop'],['lck','pre','pen','str','agi']],
 ['Talisman',['Charm','Idol','Fetish'],['res','wis','lee','spd','mag']],
 ['Cloak',['Shroud','Cape','Pall'],['res','spd','arm','agi','lck']],
];
const classes=['Bloodwarrior','Necromancer','Plague Bringer','Shadow Assassin','MageKnight'];
export const legionGear=(base:CatalogItem[]):CatalogItem[]=>themes.flatMap((theme,t)=>slots.map(([slot,nouns,stats],s)=>{
 const stat=stats[(t+s)%stats.length]??'vit';
 const tier=t%4;
 const art=base.filter(item=>item.slot===slot).map(item=>item.art);
 const shop=s>=5||s===0&&(stat==='mag'||stat==='wis')?'The Alchemist':'The Armory';
 return {name:`${theme} ${nouns[(t+s)%nouns.length]}`,art:art[(t*7+s)%Math.max(1,art.length)]??'class-0-0',slot,stat,class:classes[t%classes.length]??'Bloodwarrior',requiredLevel:[1,5,12,25][tier]??1,shop,tier};
}));
