import type { CatalogItem } from './game-rules';

/** Append-only additions (catalog IDs 356-855): fifty sets of ten pieces, one per slot. Existing IDs must never move, and `gear_catalog` holds the same rows. Each piece type has its own picture in `legion-assets.ts`; append new themes only at the end. */
const themes=['Ashen','Bonecarved','Cinderborn','Dreadwrought','Emberveil','Frostbitten','Gallowsworn','Hollowed','Ironbound','Jadefang','Kingsbane','Lichborne','Moonlit','Nightshade','Oathbroken','Palecrown','Quicksilver','Ravenmark','Stormcalled','Thornwoven','Umbral','Voidtouched','Witchfire','Wraithsilk','Bloodmoon','Gravewarden','Starfallen','Duskwarden','Cryptborn','Dawnforged','Abyssal','Blightsworn','Carrionfed','Doomgilded','Eventide','Fellblood','Ghoulhide','Hexbound','Ichorstained','Mournful','Nethersteel','Obsidian','Plaguelord','Runescarred','Sanguine','Tombforged','Vilethorn','Widowmaker','Wyrmscale','Soulreaver'];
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
/** Second collection (catalog IDs 856-1155): thirty more sets built from new kinds of pieces, pictures in `horde-assets.ts`. */
const themes2=['Barrowborn','Charnel','Deathless','Eldritch','Famine','Grimhollow','Harrowed','Inquisitor','Jackal','Kraken','Leechlord','Marrow','Nocturne','Ossuary','Penitent','Revenant','Sepulchral','Tyrant','Undying','Vesper','Warlock','Zealot','Banshee','Cursed','Dirge','Executioner','Gloom','Heretic','Mortuary','Nightmare'];
const slots2:[string,string[],string[]][]=[
 ['Main Hand',['Flail','Spear','War Axe','Twin Daggers','Crossbow'],['str','mag','agi','wis','pen']],
 ['Head',['Horned Helm','Deathmask','Circlet'],['arm','res','wis','mag','vit']],
 ['Chest',['Brigandine','Vestments','Bone Cuirass'],['vit','arm','res','str']],
 ['Gloves',['Claw Gauntlets','Bracers','Mitts'],['pre','str','agi','pen','lee']],
 ['Boots',['Greaves','Sandals','Warboots'],['spd','agi','lck','vit']],
 ['Off-Hand / Relic',['Buckler','Candle Skull','Orb'],['arm','res','mag','wis','str']],
 ['Amulet',['Torc','Medallion','Rosary'],['lee','vit','mag','wis','lck']],
 ['Ring',['Serpent Coil','Talon Ring','Bloodstone'],['lck','pre','pen','str','agi']],
 ['Talisman',['Totem','Blood Phial','Runestone'],['res','wis','lee','spd','mag']],
 ['Cloak',['Mantle','Wingcloak','Wolf Pelt'],['res','spd','arm','agi','lck']],
];
const build=(names:string[],table:[string,string[],string[]][],prefix:string):CatalogItem[]=>names.flatMap((theme,t)=>table.map(([slot,nouns,stats],s)=>{
 const stat=stats[(t+s)%stats.length]??'vit';
 const tier=t%4;
 const shop=s>=5||s===0&&(stat==='mag'||stat==='wis')?'The Alchemist':'The Armory';
 return {name:`${theme} ${nouns[(t+s)%nouns.length]}`,art:`${prefix}-${s}-${(t+s)%nouns.length}`,slot,stat,class:classes[t%classes.length]??'Bloodwarrior',requiredLevel:[1,5,12,25][tier]??1,shop,tier};
}));
export const legionGear=():CatalogItem[]=>build(themes,slots,'legion').concat(build(themes2,slots2,'horde'));
