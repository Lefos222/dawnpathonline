import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Backpack, Check, Coins, Gem, Plus, Rabbit, RefreshCw, Shield, Sword, Trash2, Gift, Sparkles } from 'lucide-react';
import { gearImages } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearRarity } from '@/lib/game-rules';
import { EquipmentShop } from './equipment-shop';
import { Currency } from './currency';
import { EquipmentInventory } from './equipment-inventory';
import type { Character, GameItem } from '@/lib/game-rules';
export function ProgressionPanel({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'buy'|'refresh'|'mount'|'equip'|'sell'|'daily'|'gearbuy'|'potionuse'|'attribute'|'point',payload?:Record<string,string|number|boolean>)=>void}) {
  if(location==='The Stable') return <section className="content-section stable-screen"><div className="section-header"><h2>Companions of the night</h2><span className="section-count">14-day rentals</span></div>{character?.mount&&<div className="mount-active"><Check/>{character.mount.name}<span>Active until {new Date(character.mount.expires).toLocaleDateString()}</span></div>}<div className="shop-grid">{[{name:'Pale Mare',art:'mare',speed:10,gold:100,stones:0},{name:'Shadow Direwolf',art:'wolf',speed:20,gold:500,stones:0},{name:'Winged Gargoyle',art:'gargoyle',speed:30,gold:1500,stones:1},{name:'Abyssal Nightmare',art:'nightmare',speed:50,gold:0,stones:25}].map(m=><article className="shop-item" key={m.name}><img className="equipment-image" src={gearImages[m.art]} alt={m.name}/><h3>{m.name}</h3><p>{m.speed}% shorter mission time</p><div className="shop-price">{m.gold>0&&<span><Currency amount={m.gold}/></span>}{m.stones>0&&<span><Currency kind="petals" amount={m.stones}/></span>}</div><Button className="gothic-button" disabled={busy} onClick={()=>act('mount',{mount:m.name})}>Rent mount<Chevron/></Button></article>)}</div></section>;
  if(location==='The Armory')return <EquipmentShop location={location} character={character} busy={busy} act={act}/>;
  if(location==='Inventory')return <EquipmentInventory character={character} busy={busy} act={act}/>;
  return null;
}
function Chevron(){return <Plus size={14}/>;}
export function DailyReward({character,busy,onClaim,claimable}:{character:Character|null;busy:boolean;onClaim:()=>void;claimable:boolean}){
  return <section className="daily-section"><div><Gift/><div><h2>The gifts of eternal night</h2><p>{claimable?`Day ${(character?.daily_streak ?? 0)+1} · Your next offering awaits.`:'Today’s offering has been claimed. Return tomorrow.'}</p></div></div><Button className="gothic-button" disabled={busy||!claimable} onClick={onClaim}>{claimable?<>Claim daily reward<Sparkles/></>:'Claimed today'}</Button></section>;
}