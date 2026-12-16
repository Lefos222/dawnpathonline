export type CovenRow={id:string;name:string;leader_id:string;level:number;members:number;glory:number;treasury:number;wins:number;losses:number;war_ready_at:string|null};
export type CovenWar={id:string;attacker_name:string;defender_name:string;attacker_power:number;defender_power:number;plunder:number;created_at:string;attacking:boolean;won:boolean};
export type Friend={id:string;status:'pending'|'accepted';incoming:boolean;name:string;class:string;gender:string;level:number};
export type Titan={season:number;character_id:string|null;name:string;class:string;gender:string;level:number;honor:number;starts_on:string;ends_on:string};
export type SocialState={season:{number:number;starts:string;ends:string};titans:Titan[];membership:string|null;covens:CovenRow[];members:{id:string;name:string;class:string;gender:string;level:number;donated:number}[];wars:CovenWar[];friends:Friend[];letters:{id:string;body:string;created_at:string;read_at:string|null;sender:string;recipient:string;sent:boolean}[];rankings:{id:string;name:string;class:string;gender:string;level:number;honor:number;completed_missions:number}[]};
/** Coven numbers shown before the server decides; `dawn_social` holds the same ones. */
export const covenUpgradeCost=(level:number)=>level*250;
export const covenMaxLevel=20;
export const covenWarRestHours=8;
export const covenMinDonation=10;
