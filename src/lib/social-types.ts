export type CovenRow={id:string;name:string;leader_id:string;level:number;members:number;glory:number;treasury:number;wins:number;losses:number;war_ready_at:string|null};
export type CovenWar={id:string;attacker_name:string;defender_name:string;attacker_power:number;defender_power:number;plunder:number;created_at:string;attacking:boolean;won:boolean};
export type Friend={id:string;character_id:string;status:'pending'|'accepted';incoming:boolean;name:string;class:string;gender:string;level:number;unread?:number;created_at?:string};
export type FriendMessage={id:string;body:string;created_at:string;mine:boolean;friend:string};
/** Longest friend chat message; `dawn_social` (`friendchat`) enforces the same limit. */
export const friendChatLimit=300;
/** What the Friends tab asks attention for: requests to answer plus unread chat messages. */
export const friendBadge=(friends:Friend[])=>friends.reduce((n,f)=>n+(f.status==='pending'?Number(f.incoming):f.unread??0),0);
export type SocialState={membership:string|null;covens:CovenRow[];members:{id:string;name:string;class:string;gender:string;level:number;donated:number}[];wars:CovenWar[];friends:Friend[];chats?:FriendMessage[];letters:{id:string;body:string;created_at:string;read_at:string|null;sender:string;recipient:string;sent:boolean}[];rankings:{id:string;name:string;class:string;gender:string;level:number;honor:number;completed_missions:number}[]};
/** Coven numbers shown before the server decides; `dawn_social` holds the same ones. */
export const covenUpgradeCost=(level:number)=>level*250;
export const covenMaxLevel=20;
export const covenWarRestHours=8;
export const covenMinDonation=10;
