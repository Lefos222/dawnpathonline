import type { BoardGift } from './board-rules';
import { additionalGear } from './equipment-variety';
import { tavernGear } from './tavern-rules';
import { forgeGear } from './equipment-forge';
import { relicGear } from './equipment-relics';
import { novaGear } from './equipment-nova';
import { grimGear } from './equipment-grim';
import { duskGear } from './equipment-dusk';
import { eclipseGear } from './equipment-eclipse';
import { runeGear } from './equipment-rune';
import { legionGear } from './equipment-legion';
import { dawnGear } from './equipment-dawn';
import type { FightState, OathState, OathReward, TitanState } from './rpg-rules';
import type { CastleState, CastleGain } from './castle-rules';
import type { RaidState, RaidOutcome } from './raid-rules';
import type { FoeState, FoeOutcome } from './foe-rules';
import type { WheelSpin } from './wheel-rules';
import { raceGoldMod } from './balance-rules';
/** Letters and numbers, with single spaces between words: 3–16 characters, no leading or trailing space. */
export const validName = (name: string) => /^[A-Za-z0-9]+(?: [A-Za-z0-9]+)*$/.test(name) && name.length >= 3 && name.length <= 16;
/** What the name field sends on: trim the ends and collapse repeated spaces to one. */
export const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ');
/** How Gold amounts grow with level: gently, so purses stay in the hundreds and low thousands. Mirrors `dawn_gold_scale` in the database. */
export const goldScale = (level: number) => Math.max(1, level) ** 0.6;
/** Gold a contract pays: its base plus a tier amount (30, 55 or 85) grown by `goldScale`. Mirrors `dawn_core`. */
export type MissionLean = 'even' | 'gold' | 'xp';
/** A contract can lean towards the purse or towards lore: one side pays half again, the other only six tenths. */
export const leanGold = (lean: MissionLean) => lean === 'gold' ? 1.5 : lean === 'xp' ? 0.6 : 1;
export const leanXp = (lean: MissionLean) => lean === 'gold' ? 0.6 : lean === 'xp' ? 1.5 : 1;
export const missionGold = (tierGold: number, level: number, race: string, lean: MissionLean = 'even') => Math.floor((20 + Math.floor(goldScale(level) * tierGold * leanGold(lean))) * raceGoldMod(race));
export const missionXp = (tierXp: number, level: number, lean: MissionLean = 'even') => Math.floor(level * tierXp * leanXp(lean));
export const xpRequired = (level: number) => Math.floor(40 * level ** 1.4);
/** Share of the level already earned, for the player card's bar. */
export const xpShare = (xp: number, level: number) => Math.max(0, Math.min(1, xp / Math.max(1, xpRequired(level))));
export const attributeCost = (purchased: number) => Math.min(100000000, Math.floor(10 + 2 * purchased + 0.06 * purchased ** 2.3));
export const statDefinitions = [
  {key:'str',name:'Strength',effect:'Physical attack'}, {key:'agi',name:'Agility',effect:'Finesse attack & evasion'},
  {key:'mag',name:'Magic',effect:'Spell attack & warding'}, {key:'vit',name:'Vitality',effect:'Maximum health'},
  {key:'lck',name:'Luck',effect:'Critical strike chance'}, {key:'wis',name:'Wisdom',effect:'Plague damage'},
  {key:'pre',name:'Precision',effect:'Critical strike chance'}, {key:'spd',name:'Speed',effect:'Dodge chance'},
  {key:'arm',name:'Armor',effect:'Incoming damage reduction'}, {key:'res',name:'Resistance',effect:'Incoming damage reduction'},
  {key:'pen',name:'Penetration',effect:'Damage multiplier'}, {key:'lee',name:'Lifesteal',effect:'Heal on successful attacks'},
] as const;
/** The five attributes a hero trains. Each one raises every stat inside it by one; `dawn_attribute_group` in the database holds the same lists. */
export const attributeGroups = [
  { key: 'strength', name: 'Strength', art: 'str', stats: ['str', 'pen'], effect: 'Every blow lands harder and cuts through armour' },
  { key: 'dexterity', name: 'Dexterity', art: 'agi', stats: ['agi', 'spd', 'pre'], effect: 'Dodging, speed and critical strikes' },
  { key: 'intelligence', name: 'Intelligence', art: 'mag', stats: ['mag', 'wis'], effect: 'Spell power and plague damage' },
  { key: 'constitution', name: 'Constitution', art: 'vit', stats: ['vit', 'arm', 'res'], effect: 'More health, less damage taken' },
  { key: 'luck', name: 'Luck', art: 'lck', stats: ['lck', 'lee'], effect: 'Lucky criticals and life stolen with each hit' },
] as const;
export type AttributeGroup = (typeof attributeGroups)[number];
export const attributeGroupOf = (stat: string) => attributeGroups.find(group => (group.stats as readonly string[]).includes(stat));
/** What the hero sees for an attribute: the average of the stats inside it, gear included. */
export const groupValue = (attributes: Record<string, number>, group: AttributeGroup) => Math.round(group.stats.reduce((sum, stat) => sum + (attributes[stat] ?? 10), 0) / group.stats.length);
/** Gold for the next training of an attribute. It climbs steadily instead of doubling, so training stays worth buying at every level. Mirrors `dawn_core`. */
export const groupCost = (bought: Record<string, number>, group: AttributeGroup) => attributeCost(bought[group.stats[0]] ?? 0);
// One trained attribute per class, each class its own: Strength, Dexterity, Intelligence, Constitution.
export const classPrimaryGroup: Record<string, string> = { 'Bloodwarrior': 'strength', 'Shadow Assassin': 'dexterity', 'Necromancer': 'intelligence', 'Plague Bringer': 'constitution', 'MageKnight': 'strength' };
const groupedLabel = (stats: { stat: string; bonus: number }[]) => { const totals = new Map<string, number>(); for (const each of stats) { const name = attributeGroupOf(each.stat)?.name ?? each.stat.toUpperCase(); totals.set(name, (totals.get(name) ?? 0) + each.bonus); } return [...totals].map(([name, bonus]) => `+${bonus} ${name}`).join(' · '); };
export const classPrimaryStats:Record<string,string[]> = {'Bloodwarrior':['str','vit','arm'],'Necromancer':['mag','wis','lee'],'Plague Bringer':['mag','wis','res'],'Shadow Assassin':['agi','spd','pre'],'MageKnight':['str','mag','arm']};
// The one stat each bloodline is built around. Training it is the class path, and
// the inventory marks it with Blood Dust so the next upgrade is never a guess.
export const classPrimaryStat:Record<string,string> = {'Bloodwarrior':'str','Necromancer':'mag','Plague Bringer':'wis','Shadow Assassin':'agi','MageKnight':'str'};
export const primaryStatFor=(className:string)=>classPrimaryStat[className]??'str';
export const equipmentSlots=['Head','Chest','Gloves','Boots','Main Hand','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak'] as const;
export const backpackCapacity=10;
export const backpackHasSpace=(inventoryLength:number)=>inventoryLength<backpackCapacity;
/** A finished mission waits at the gate until the backpack has room for its loot. */
export const missionAwaitingSpace=(activity:Character['activity'],remainingSeconds:number,inventoryLength:number)=>!!activity&&remainingSeconds<=0&&activity.type==='mission'&&!backpackHasSpace(inventoryLength);
export const shopRefreshSeconds=30*60;
export const shopEpoch=(milliseconds:number)=>Math.floor(milliseconds/(shopRefreshSeconds*1000));
export const shopAvailable=(index:number,epoch:number)=>Number.isInteger(index)&&index>=0&&index<gearCatalog.length&&(index%10+epoch)%2===0;
export const shopStockSize=6;
export const shopStock=<T extends {index:number}>(items:T[],epoch:number,size=shopStockSize):T[]=>{const seeded=(i:number)=>{let h=(i*2654435761+epoch*40503)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h;};return [...items].sort((a,b)=>seeded(a.index)-seeded(b.index)).slice(0,size);};
/** One Petal brings a fresh shipment at once: each one moves the stock seed on by one until the next thirty-minute epoch. Mirrors `shopship` in `dawn_loadout`. */
export const shopShipmentPetals=1;
/** Some Uncommon and better pieces also cost 1-11 Petals; which ones, and how many of the stock, changes with every shipment. Mirrors `dawn_shop_petals`. */
export const gearPetals=(seed:number,index:number)=>{
 if((gearCatalog[index]?.tier??0)<1)return 0;
 const h=((seed%100003)*7919+index*104729+12345)%1000003;
 const share=[25,50,75][((seed%100003)*7919+13)%3]??25;
 return h%100<share?1+Math.floor(h/100)%11:0;
};
export const shopSeed=(epoch:number,shipments:number)=>epoch+Math.max(0,shipments);
/** Stable rentals; the same prices are charged by `mount` in `dawn_game`. */
export const steeds=[{name:'Pale Mare',art:'mare',speed:10,gold:10000,stones:0},{name:'Shadow Direwolf',art:'wolf',speed:20,gold:20000,stones:0},{name:'Winged Gargoyle',art:'gargoyle',speed:30,gold:35000,stones:5},{name:'Abyssal Nightmare',art:'nightmare',speed:50,gold:50000,stones:25}] as const;
/** An account keeps at most this many characters; `dawn_roster` and the insert guard enforce it. */
export const maxCharacters=3;
export type RosterEntry={id:string;name:string;race:string;class:string;gender:string;level:number;xp:number;gold:number;bloodstones:number;hearts:number;active:boolean};
export const shopSecondsRemaining=(milliseconds:number)=>shopRefreshSeconds-Math.floor(milliseconds/1000)%shopRefreshSeconds;
export const arenaCooldownSeconds=600;
export const adventureCost=0;
/** Blood is sold only by the Innkeeper: one Red Petal a cup, ten cups a day. Mirrors `refill` in `dawn_game`. */
export const dailyBloodRefills=10;
export const bloodRefillAmount=25;
export const petalRefillCost=1;
export const potionDefinitions=[{stat:'str',name:'Bloodfire Elixir'},{stat:'mag',name:'Soulglass Draught'},{stat:'agi',name:'Nightwind Tonic'},{stat:'vit',name:'Golden Revenant'}] as const;
export const potionPrice=(level:number)=>Math.floor(goldScale(level)*70);
export const potionBonus=(level:number)=>Math.max(3,level*2);
export const refillRemaining=(count:number)=>Math.max(0,dailyBloodRefills-count);
export const legacyGearCatalog=[
 {name:'Bloodforged Blade',art:'blade',slot:'Main Hand',stat:'str'}, {name:'Soulglass Staff',art:'staff',slot:'Main Hand',stat:'mag'},
 {name:'Pestilent Scythe',art:'scythe',slot:'Main Hand',stat:'wis'}, {name:'Nightfang Daggers',art:'daggers',slot:'Main Hand',stat:'agi'},
 {name:'Gravekeeper Helm',art:'helmet',slot:'Head',stat:'arm'}, {name:'Crimson Cuirass',art:'chest',slot:'Chest',stat:'vit'},
 {name:'Ironbound Gauntlets',art:'gloves',slot:'Gloves',stat:'pre'}, {name:'Cryptwalker Boots',art:'boots',slot:'Boots',stat:'spd'},
 {name:'Shadowwoven Cloak',art:'cloak',slot:'Cloak',stat:'res'}, {name:'Crimson Signet',art:'ring',slot:'Ring',stat:'lck'},
 {name:'Wraith Amulet',art:'amulet',slot:'Amulet',stat:'lee'}, {name:'Whispering Grimoire',art:'relic',slot:'Off-Hand / Relic',stat:'mag'},
 {name:'Moonbound Talisman',art:'talisman',slot:'Talisman',stat:'res'},
] as const;
export type CatalogItem={name:string;art:string;slot:string;stat:string;class:string;requiredLevel:number;shop:string;tier:number;secondary?:string;/** Further attributes on pieces that carry three or four; each grants half the main bonus, like `secondary`. */extra?:string[]};
// Roughly every third piece of gear carries a second stat as well as its main one.
// The database tags the same catalog rows, so the shop preview and the awarded
// item always agree on which pieces roll twice.
const secondaryBySlot:Record<string,string>={'Main Hand':'pen','Head':'res','Chest':'arm','Gloves':'pre','Boots':'spd','Off-Hand / Relic':'res','Amulet':'vit','Ring':'lck','Talisman':'wis','Cloak':'arm'};
export const catalogSecondary=(index:number,primary:string,slot:string)=>{
 if(index%3!==0)return undefined;
 const mapped=secondaryBySlot[slot]??'vit';
 return mapped===primary?(primary==='vit'?'arm':'vit'):mapped;
};
export const secondaryGearBonus=(level:number,index:number)=>Math.max(1,Math.floor(gearBonus(level,index)/2));
/** What a catalog piece will grant at this level: one stat, or two on the pieces that roll twice. */
export const catalogStatLabel=(level:number,index:number)=>{
 const item=gearCatalog[index];if(!item)return '';
 const stats=[{stat:item.stat,bonus:gearBonus(level,index)}];
 for(const more of [item.secondary,...(item.extra??[])])if(more&&!stats.some(s=>s.stat===more))stats.push({stat:more,bonus:secondaryGearBonus(level,index)});
 return groupedLabel(stats);
};
const classNames=['Bloodwarrior','Necromancer','Plague Bringer','Shadow Assassin'];
const setNames=['Bloodforged','Soulbound','Pestilent','Nightfang'];
const setSlots=['Main Hand','Head','Chest','Gloves','Boots','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak'];
const pieces=['Weapon','Helm','Armor','Gauntlets','Boots','Relic','Amulet','Signet','Talisman','Mantle'];
const tierLevels=[1,5,12,25];
const earlierGear:CatalogItem[]=Array.from({length:160},(_,index)=>{
 const tier=Math.floor(index/40),classIndex=Math.floor(index%40/10),piece=index%10;
 const primary=['str','mag','wis','agi'][classIndex]??'str';
 return {name:`${['Initiate','Adept','Elder','Sovereign'][tier]} ${setNames[classIndex]} ${pieces[piece]}`,art:`class-${classIndex}-${piece}`,slot:setSlots[piece]??'Main Hand',stat:[primary,'arm','vit','pre','spd',primary,'lee','lck','res','res'][piece]??primary,class:classNames[classIndex]??'Bloodwarrior',requiredLevel:tierLevels[tier]??1,shop:piece>=5||piece===0&&(classIndex===1||classIndex===2)?'The Alchemist':'The Armory',tier};
}).concat(additionalGear,tavernGear,forgeGear,relicGear,novaGear,grimGear,duskGear,eclipseGear,runeGear);
export const gearCatalog:CatalogItem[]=earlierGear.concat(legionGear(),dawnGear()).map((item,index)=>{if(item.extra)return item;const secondary=catalogSecondary(index,item.stat,item.slot);return secondary?{...item,secondary}:item;});
/** Shops always sell at the buyer's own level: price and power follow the level, the tier only adds rarity. */
export const gearPrice=(level:number,index:number)=>Math.floor(goldScale(level)*(90+(index%10)*15)*(1+(gearCatalog[index]?.tier??0)*0.75));
export const gearRarity=(index:number)=>['Common','Uncommon','Rare','Epic'][gearCatalog[index]?.tier??0]??'Common';
/** Rare and Epic pieces (tier 2+) reach the shops only from this level; mirrors the purchase gate in `dawn_loadout`. */
export const fineGearLevel=30;
export const shopSells=(level:number,index:number)=>(gearCatalog[index]?.tier??0)<2||level>=fineGearLevel;
/** The main attribute of a piece: a little over its level, and an eighth more for every step of rarity. Mirrors `dawn_gear_bonus`. */
export const tierBonus=(level:number,tier:number)=>Math.max(Math.max(1,level)+1+tier*2,Math.floor((Math.max(1,level)+2)*(100+12*tier)/100));
export const gearBonus=(level:number,index:number)=>tierBonus(level,gearCatalog[index]?.tier??0);
export const huntRules=(level:number,index:number)=>({requiredLevel:1+Math.floor(index/3)*3,seconds:300+index*45,energy:5+Math.floor(index/3),gold:Math.floor(level*(20+index*4)),xp:level*(6+Math.floor(index/2))});
export const instantCost = (remainingSeconds: number) => Math.max(0, Math.ceil(remainingSeconds / 300));
export const regenerateEnergy = (energy: number, elapsedSeconds: number) => Math.min(100, energy + Math.max(0, Math.floor(elapsedSeconds / 300)));
export const missionGoldBase = 20;
export const missionDefinitions = [
  { id: 1, name: 'Hunt the Inquisition Scout', description: 'A silver-cloaked scout watches the cathedral road. Ensure his report never reaches the dawn.', tier: 'Short', minutes: 5, energy: 5, xp: 12, gold: 30, image: 'human' },
  { id: 2, name: 'Clear the Forgotten Crypt', description: 'Something stirs beneath the old burial ground. Descend into the crypt and silence it.', tier: 'Standard', minutes: 10, energy: 10, xp: 20, gold: 55, image: 'spirit' },
  { id: 3, name: 'Raid the Alchemist’s Carriage', description: 'Stolen blood is being carried through the blackwood. Intercept the carriage before sunrise.', tier: 'Difficult', minutes: 15, energy: 15, xp: 32, gold: 85, image: 'vampire' },
] as const;
export type BattleTurn = { actor: string; ability: string; damage: number; playerHp: number; enemyHp: number; round: number };
export type GameItem = { id:string; name:string; rarity:string; slot:string; stat?:string; art?:string; level:number; bonus:number; equipped:boolean; sell:number; stats?:Record<string,number>; enchant?:number; tier?:number; secondary?:string; extra?:string[] };
/** Every stat a piece of gear grants. Older pieces carry one; newer ones can carry two. */
export const itemStats=(item:Pick<GameItem,'stat'|'bonus'|'stats'>):{stat:string;bonus:number}[]=>{
 const stats=item.stats&&Object.keys(item.stats).length?item.stats:(item.stat?{[item.stat]:item.bonus}:{});
 return Object.entries(stats).map(([stat,bonus])=>({stat,bonus}));
};
export const itemStatLabel=(item:Pick<GameItem,'stat'|'bonus'|'stats'>)=>groupedLabel(itemStats(item));
export const itemPower=(item:Pick<GameItem,'stat'|'bonus'|'stats'>)=>itemStats(item).reduce((total,s)=>total+s.bonus,0);
export type Character = {
  id: string; name: string; race: string; class: string; gender: string; level: number; xp: number; gold: number; bloodstones: number; hearts?: number;
  blood_energy: number; attributes: Record<string, number>; bought: Record<string, number>; attribute_points: number;
  activity: null | { type: string; name: string; ends: string; id?: number; monster?:number; stage?:number; started?:string; gold: number; xp?: number };
  completed_missions: number; inventory: GameItem[]; mount: null|{name:string;speed:number;expires:string}; daily_streak:number; daily_date:string|null; shop_sold:number[]; refill_count:number; catacomb_stage?:number;
  equipment:Record<string,GameItem>; honor:number; arena_ready_at:string|null; shop_epoch?:number; shop_reroll?:number; board_month?:string|null; board_claims?:number; board_date?:string|null;
  potion_inventory:Record<string,number>;potion_buffs:Record<string,{bonus:number;remaining:number}>;
  /** Gem pouch (`kind:level` → count), the ten slot sockets, today's digs and the Dark Altar record; written only by `dawn_arcane`. */
  gems?:Record<string,number>; gem_sockets?:Record<string,{kind:string;level:number}>; gem_day?:string|null; gem_digs?:number;
  /** The Dawn Path step, talents, Blood Iron, lifetime oaths and the battle under way; written only by the game. */
  story_step?:number; talents?:Record<string,number>; iron?:number; oath_total?:number; fight?:FightState|null;
};
export type ArenaOpponent={id:string;name:string;race:string;class:string;gender:string;level:number;honor:number;rating:number;challengeable:boolean};
export type GameResponse = { character: Character | null; serverTime: string; castle?: CastleState; wheel?: { spins: number }; raids?: RaidState; foes?: FoeState; fight?: FightState | null; oaths?: OathState; titan?: TitanState; result?: { oath?: OathReward; forge?: { did: string; iron?: number; name?: string }; arcane?: { did: string; kind?: string; level?: number }; raid?: RaidOutcome; foe?: FoeOutcome; board?: BoardGift; gain?: CastleGain; gains?: { wood: number; stone: number; gold: number; xp: number }; spin?: WheelSpin; title?: string; victory?: boolean; fee?:number; gold?: number; xp?: number; log?: BattleTurn[]; maxHp?: number; enemyMaxHp?: number; loot?:GameItem; monster?:number;stage?:number;caravanXp?:number;honor?:number;opponent?:{name:string;class:string;gender:string;race:string};gift?:{gold:number;petals:number;hearts:number} } };