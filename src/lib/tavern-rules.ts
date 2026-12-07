export const missionDropChance=0.40;
export const guardHours=[1,2,3,4,5,6,7,8,9,10] as const;
export const validGuardHours=(hours:number)=>Number.isInteger(hours)&&hours>=1&&hours<=10;
export const guardGold=(level:number,hours:number)=>validGuardHours(hours)?Math.floor(Math.max(1,level)**0.6*35*hours):0;
export const tavernGear=[
 {name:'Hearthreaver Axe',art:'tavern-0',class:'Bloodwarrior',slot:'Main Hand',stat:'str',requiredLevel:1,shop:'The Armory',tier:0},
 {name:'Lantern of Lost Souls',art:'tavern-1',class:'Necromancer',slot:'Main Hand',stat:'mag',requiredLevel:1,shop:'The Alchemist',tier:0},
 {name:'Feverchain Censer',art:'tavern-2',class:'Plague Bringer',slot:'Main Hand',stat:'wis',requiredLevel:1,shop:'The Alchemist',tier:0},
 {name:'Moonsteel Crossbow',art:'tavern-3',class:'Shadow Assassin',slot:'Main Hand',stat:'agi',requiredLevel:1,shop:'The Armory',tier:0},
 {name:'Infernal Host Plate',art:'tavern-4',class:'Bloodwarrior',slot:'Chest',stat:'vit',requiredLevel:5,shop:'The Armory',tier:1},
 {name:'Crown of the Last Rite',art:'tavern-5',class:'Necromancer',slot:'Head',stat:'res',requiredLevel:5,shop:'The Armory',tier:1},
 {name:'Viridian Plague Signet',art:'tavern-6',class:'Plague Bringer',slot:'Ring',stat:'lck',requiredLevel:5,shop:'The Alchemist',tier:1},
 {name:'Ravenflight Mantle',art:'tavern-7',class:'Shadow Assassin',slot:'Cloak',stat:'spd',requiredLevel:5,shop:'The Alchemist',tier:1},
];