/** Append-only additions (catalog IDs 212-227): existing IDs must never move, and `gear_catalog` holds the same rows. */
const rows:[string,string,string,string,number,string][]=[
 ['Gravetide Halberd','The Armory','Main Hand','str',1,'Bloodwarrior'],
 ['Crimson Fang Katana','The Armory','Main Hand','agi',2,'Shadow Assassin'],
 ['Staff of the Weeping Moon','The Alchemist','Main Hand','mag',1,'Necromancer'],
 ['Plaguebell Mace','The Alchemist','Main Hand','wis',0,'Plague Bringer'],
 ['Dreadknight Cuirass','The Armory','Chest','arm',2,'Bloodwarrior'],
 ['Bloodthorn Crown','The Armory','Head','vit',1,'Necromancer'],
 ['Gravewarden Greaves','The Armory','Boots','spd',0,'Plague Bringer'],
 ['Talon Gauntlets','The Armory','Gloves','pre',1,'Shadow Assassin'],
 ['Ring of the Red Eclipse','The Alchemist','Ring','lck',2,'Bloodwarrior'],
 ['Bonewrought Band','The Alchemist','Ring','pen',0,'Necromancer'],
 ['Heart of the Martyr','The Alchemist','Off-Hand / Relic','lee',2,'Plague Bringer'],
 ['Chalice of Black Tears','The Alchemist','Off-Hand / Relic','mag',1,'Shadow Assassin'],
 ['Raven Skull Amulet','The Alchemist','Amulet','res',0,'Bloodwarrior'],
 ['Nightveil Shroud','The Armory','Cloak','agi',1,'Necromancer'],
 ['Coffin-Nail Talisman','The Alchemist','Talisman','str',0,'Plague Bringer'],
 ['Vampire Lord’s Mantle','The Armory','Cloak','vit',2,'Shadow Assassin'],
];
export const relicGear=rows.map(([name,shop,slot,stat,tier,cls],i)=>({name,art:`relic-${i}`,slot,stat,class:cls,requiredLevel:[1,5,12][tier]??1,shop,tier}));
