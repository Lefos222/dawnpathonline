import { useState } from 'react';
import { EquipmentShop } from './equipment-shop';
import { Currency } from './currency';
import { Button } from '@/components/ui/button';
import { Coins, Flame, Swords, Sparkles, Lock, ChevronLeft, ChevronRight, ScrollText, Clock } from 'lucide-react';
import { gearImages, monsters } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearRarity, huntRules, type Character, type GameResponse } from '@/lib/game-rules';
import { ArenaPanel } from './arena-panel';
import { PotionPanel } from './potion-panel';
import { SocialPanel } from './social-panel';
import { HoodedPanel } from './hooded-panel';
export function WorldPanel({location,character,busy,act,redeem,userId,onSignIn,now,onGo,title,onTitle}:{location:string;character:Character|null;busy:boolean;redeem:(code:string)=>Promise<GameResponse|undefined>;act:(action:'gearbuy'|'shopship'|'hunt'|'arena'|'potionbuy'|'potionuse'|'guildcreate'|'guildjoin'|'guildleave'|'guildupgrade'|'guilddonate'|'guildkick'|'guildwar'|'friendrequest'|'friendaccept'|'frienddecline'|'friendremove'|'mailsend'|'mailread'|'maildelete',payload:Record<string,string|number|boolean>)=>Promise<void>;userId:string|null;onSignIn:()=>void;now:number;onGo:(name:string)=>void;title:string;onTitle:(title:string)=>void}){
 const [shopTab,setShopTab]=useState('equipment');
 if(location==='The Hooded One')return <HoodedPanel character={character} busy={busy} redeem={redeem}/>;
 if(location==='Blood Arena')return <ArenaPanel character={character} busy={busy} act={act} now={now}/>;
 if(location==='The Alchemist')return <><div className="magic-shop-tabs collection-tabs"><Button variant="ghost" aria-pressed={shopTab==='equipment'} onClick={()=>setShopTab('equipment')}><Sparkles/>Equipment</Button><Button variant="ghost" aria-pressed={shopTab==='potions'} onClick={()=>setShopTab('potions')}><Flame/>Potions</Button></div>{shopTab==='potions'&&character?<PotionPanel character={character} busy={busy} act={act}/>:<EquipmentShop location={location} character={character} busy={busy} act={act}/>}</>;
 if(['The Coven','Mail','Hall of Fame'].includes(location)&&character)return <SocialPanel key={location} location={location} character={character} busy={busy} act={act} onGo={onGo} title={title} onTitle={onTitle}/>;
 return null;
}