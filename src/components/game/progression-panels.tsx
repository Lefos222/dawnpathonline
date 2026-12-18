import { Button } from '@/components/ui/button';
import { Gift, Sparkles } from 'lucide-react';
import { EquipmentShop } from './equipment-shop';
import { EquipmentInventory } from './equipment-inventory';
import type { Character } from '@/lib/game-rules';
export function ProgressionPanel({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'buy'|'refresh'|'equip'|'sell'|'daily'|'gearbuy'|'shopship'|'potionuse'|'attribute'|'point',payload?:Record<string,string|number|boolean>)=>void}) {
  if(location==='The Armory')return <EquipmentShop location={location} character={character} busy={busy} act={act}/>;
  if(location==='Inventory')return <EquipmentInventory character={character} busy={busy} act={act}/>;
  return null;
}
export function DailyReward({character,busy,onClaim,claimable}:{character:Character|null;busy:boolean;onClaim:()=>void;claimable:boolean}){
  return <section className="daily-section"><div><Gift/><div><h2>The gifts of eternal night</h2><p>{claimable?`Day ${(character?.daily_streak ?? 0)+1} · Your next offering awaits.`:'Today’s offering has been claimed. Return tomorrow.'}</p></div></div><Button className="gothic-button" disabled={busy||!claimable} onClick={onClaim}>{claimable?<>Claim daily reward<Sparkles/></>:'Claimed today'}</Button></section>;
}