export const validName = (name: string) => /^[A-Za-z0-9]{3,16}$/.test(name);
export const xpRequired = (level: number) => Math.floor(100 * level ** 1.35);
export const attributeCost = (purchased: number) => Math.min(100000000, Math.floor(5 * 1.12 ** Math.min(purchased,130)) + purchased * 2);
export const statDefinitions = [
  {key:'str',name:'Strength',effect:'Physical attack'}, {key:'agi',name:'Agility',effect:'Finesse attack & evasion'},
  {key:'mag',name:'Magic',effect:'Spell attack & warding'}, {key:'vit',name:'Vitality',effect:'Maximum health'},
  {key:'lck',name:'Luck',effect:'Critical strike chance'}, {key:'wis',name:'Wisdom',effect:'Plague damage'},
  {key:'pre',name:'Precision',effect:'Critical strike chance'}, {key:'spd',name:'Speed',effect:'Dodge chance'},
  {key:'arm',name:'Armor',effect:'Incoming damage reduction'}, {key:'res',name:'Resistance',effect:'Incoming damage reduction'},
  {key:'pen',name:'Penetration',effect:'Damage multiplier'}, {key:'lee',name:'Lifesteal',effect:'Heal on successful attacks'},
] as const;
export const classPrimaryStats:Record<string,string[]> = {'Bloodwarrior':['str','vit','arm'],'Necromancer':['mag','wis','lee'],'Plague Bringer':['mag','wis','res'],'Shadow Assassin':['agi','spd','pre']};
export const instantCost = (remainingSeconds: number) => Math.max(0, Math.ceil(remainingSeconds / 300));
export const regenerateEnergy = (energy: number, elapsedSeconds: number) => Math.min(100, energy + Math.max(0, Math.floor(elapsedSeconds / 300)));
export const missionDefinitions = [
  { id: 1, name: 'Hunt the Inquisition Scout', description: 'A silver-cloaked scout watches the cathedral road. Ensure his report never reaches the dawn.', tier: 'Short', minutes: 5, energy: 5, xp: 8, gold: 25, image: 'human' },
  { id: 2, name: 'Clear the Forgotten Crypt', description: 'Something stirs beneath the old burial ground. Descend into the crypt and silence it.', tier: 'Standard', minutes: 10, energy: 10, xp: 15, gold: 45, image: 'spirit' },
  { id: 3, name: 'Raid the Alchemist’s Carriage', description: 'Stolen blood is being carried through the blackwood. Intercept the carriage before sunrise.', tier: 'Difficult', minutes: 15, energy: 15, xp: 24, gold: 70, image: 'vampire' },
] as const;
export type BattleTurn = { actor: string; ability: string; damage: number; playerHp: number; enemyHp: number; round: number };
export type GameItem = { id:string; name:string; rarity:string; slot:string; stat?:string; level:number; bonus:number; equipped:boolean; sell:number };
export type Character = {
  id: string; name: string; race: string; class: string; gender: string; level: number; xp: number; gold: number; bloodstones: number;
  blood_energy: number; attributes: Record<string, number>; bought: Record<string, number>; attribute_points: number;
  activity: null | { type: string; name: string; ends: string; id?: number; monster?:number; gold: number; xp?: number };
  completed_missions: number; inventory: GameItem[]; mount: null|{name:string;speed:number;expires:string}; daily_streak:number; daily_date:string|null; shop_sold:number[]; refill_count:number;
};
export type GameResponse = { character: Character | null; serverTime: string; result?: { title?: string; victory?: boolean; gold?: number; xp?: number; log?: BattleTurn[]; maxHp?: number; enemyMaxHp?: number; loot?:GameItem; monster?:number } };