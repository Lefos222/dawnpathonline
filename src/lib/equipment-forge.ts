/** Append-only additions (catalog IDs 196-211): existing IDs must never move, and `gear_catalog` holds the same rows. */
const rows:[string,string,string,string,number,string][]=[
 ['Bonecrusher Maul','The Armory','Main Hand','str',0,'Bloodwarrior'],
 ['Bloodoath Greatsword','The Armory','Main Hand','pen',2,'Bloodwarrior'],
 ['Warden’s Tower Shield','The Armory','Off-Hand / Relic','arm',1,'Bloodwarrior'],
 ['Wolfpelt War Cloak','The Armory','Cloak','vit',1,'Bloodwarrior'],
 ['Gravewhisper Scythe','The Alchemist','Main Hand','mag',0,'Necromancer'],
 ['Skull of the First Lich','The Alchemist','Off-Hand / Relic','mag',2,'Necromancer'],
 ['Tome of Hollow Names','The Alchemist','Talisman','wis',1,'Necromancer'],
 ['Shroud of Mourners','The Alchemist','Cloak','res',1,'Necromancer'],
 ['Leechglass Flail','The Alchemist','Main Hand','wis',0,'Plague Bringer'],
 ['Miasma Lantern','The Alchemist','Off-Hand / Relic','mag',2,'Plague Bringer'],
 ['Sporebloom Amulet','The Alchemist','Amulet','lee',1,'Plague Bringer'],
 ['Ratcatcher’s Boots','The Armory','Boots','spd',1,'Plague Bringer'],
 ['Fang of the Eclipse','The Armory','Main Hand','agi',0,'Shadow Assassin'],
 ['Bloodthorn Rapier','The Armory','Main Hand','pen',2,'Shadow Assassin'],
 ['Smokeglass Talisman','The Alchemist','Talisman','lck',1,'Shadow Assassin'],
 ['Widowsilk Amulet','The Alchemist','Amulet','lee',1,'Shadow Assassin'],
];
export const forgeGear=rows.map(([name,shop,slot,stat,tier,cls],i)=>({name,art:`forge-${i}`,slot,stat,class:cls,requiredLevel:[1,5,12][tier]??1,shop,tier}));
