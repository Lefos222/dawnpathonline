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
/** Third collection (catalog IDs 1156-1405): twenty-five mage sets (five colours of five orders) of wands, spellbooks and sorcerer's garb; every piece kind is painted in each colour, pictures in `arcane-assets.ts`. */
const tints=['Crimson','Violet','Azure','Amber','Venom'];
const orders=['Hexweaver','Covenant','Spellwright','Runeseer','Dreadmage'];
const themes3=tints.flatMap(tint=>orders.map(order=>`${tint} ${order}`));
const slots3:[string,string[],string[]][]=[
 ['Main Hand',['Wand','Runestaff','Ritual Sickle'],['mag','wis','pen','str','agi']],
 ['Head',['Witch Hat','Mage Hood'],['wis','res','mag','arm','vit']],
 ['Chest',['Warlock Coat'],['vit','res','arm','mag']],
 ['Gloves',['Rune Gloves'],['pre','mag','agi','pen','lee']],
 ['Boots',['Sorcerer Boots'],['spd','agi','lck','vit']],
 ['Off-Hand / Relic',['Spellbook','Open Grimoire','Crystal Ball'],['mag','wis','res','arm','str']],
 ['Amulet',['Eye Pendant'],['lee','vit','mag','wis','lck']],
 ['Ring',['Moon Ring'],['lck','pre','pen','mag','agi']],
 ['Talisman',['Skull Chalice','Voodoo Doll'],['res','wis','lee','spd','mag']],
 ['Cloak',['Raven Cloak'],['res','spd','arm','agi','lck']],
];
const build=(names:string[],table:[string,string[],string[]][],prefix:string,tinted=false):CatalogItem[]=>names.flatMap((theme,t)=>table.map(([slot,nouns,stats],s)=>{
 const stat=stats[(t+s)%stats.length]??'vit';
 const tier=t%4;
 const shop=s>=5||s===0&&(stat==='mag'||stat==='wis')?'The Alchemist':'The Armory';
 return {name:`${theme} ${nouns[(t+s)%nouns.length]}`,art:`${prefix}-${s}-${(t+s)%nouns.length}${tinted?`-${Math.floor(t/5)}`:''}`,slot,stat,class:classes[t%classes.length]??'Bloodwarrior',requiredLevel:[1,5,12,25][tier]??1,shop,tier};
}));
/** Fourth collection (catalog IDs 1406-2205): eighty sets whose pieces carry two, three or four attributes (`extra`), drawn from all three piece tables and all five mage colours. */
const mythA=['Elder','Fallen','Royal','Savage','Silent','Blessed','Forsaken','Eternal'];
const mythB=['Dragon','Lich','Raven','Wolf','Serpent','Spider','Phoenix','Kraken','Wraith','Titan'];
const mythic=():CatalogItem[]=>mythA.flatMap((a,i)=>mythB.map((b,j)=>({theme:`${a} ${b}`,t:i*10+j}))).flatMap(({theme,t})=>{
 const table=[slots,slots2,slots3][t%3]??slots,prefix=['legion','horde','arcane'][t%3]??'legion';
 return table.map(([slot,nouns,stats],s)=>{
  const n=(t+s)%nouns.length,stat=stats[(t+s)%stats.length]??'vit',tier=t%4;
  const extra=Array.from({length:1+(t+s)%3},(_,k)=>stats[(t+s+1+k)%stats.length]??'vit').filter((e,k,all)=>e!==stat&&all.indexOf(e)===k);
  const shop=s>=5||s===0&&(stat==='mag'||stat==='wis')?'The Alchemist':'The Armory';
  return {name:`${theme} ${nouns[n]}`,art:`${prefix}-${s}-${n}${t%3===2?`-${t%5}`:''}`,slot,stat,class:classes[t%classes.length]??'Bloodwarrior',requiredLevel:[1,5,12,25][tier]??1,shop,tier,extra};
 });
});
export const legionGear=():CatalogItem[]=>build(themes,slots,'legion').concat(build(themes2,slots2,'horde'),build(themes3,slots3,'arcane',true),mythic());
