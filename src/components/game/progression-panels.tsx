import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Backpack, Check, Coins, Gem, Plus, Rabbit, RefreshCw, Shield, Sword, Trash2, Gift, Sparkles } from 'lucide-react';
import { gearImages } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearRarity } from '@/lib/game-rules';
import { EquipmentInventory } from './equipment-inventory';
import type { Character, GameItem } from '@/lib/game-rules';
export function ProgressionPanel({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'buy'|'refresh'|'mount'|'equip'|'sell'|'daily'|'gearbuy',payload?:Record<string,string|number|boolean>)=>void}) {
  if(location==='The Stable') return <section className="content-section"><div className="section-header"><h2>Companions of the night</h2><span className="section-count">14-day rentals</span></div>{character?.mount&&<div className="mount-active"><Check/>{character.mount.name}<span>Active until {new Date(character.mount.expires).toLocaleDateString()}</span></div>}<div className="shop-grid">{[{name:'Pale Mare',art:'mare',speed:10,gold:100,stones:0},{name:'Shadow Direwolf',art:'wolf',speed:20,gold:500,stones:0},{name:'Winged Gargoyle',art:'gargoyle',speed:30,gold:1500,stones:1},{name:'Abyssal Nightmare',art:'nightmare',speed:50,gold:0,stones:25}].map(m=><article className="shop-item" key={m.name}><img className="equipment-image" src={gearImages[m.art]} alt={m.name}/><h3>{m.name}</h3><p>{m.speed}% shorter mission time</p><div className="shop-price">{m.gold>0&&<span><Coins/>{m.gold.toLocaleString()}</span>}{m.stones>0&&<span><Gem/>{m.stones}</span>}</div><Button className="gothic-button" disabled={busy} onClick={()=>act('mount',{mount:m.name})}>Rent mount<Chevron/></Button></article>)}</div></section>;
  if(location==='The Armory') return <section className="content-section shop-screen"><div className="section-header"><h2>The Graveforger’s Collection</h2></div><div className="shop-grid">{gearCatalog.map((item,i)=><article className={`shop-item rarity-${gearRarity(i)}`} key={item.name}><img className="equipment-image" src={gearImages[item.art]} alt={item.name}/><span className="item-rarity">{gearRarity(i)} · {item.slot}</span><h3>{item.name}</h3><p>Level {character?.level??1} · +{(character?.level??1)+2+Math.floor(i/4)} {item.stat.toUpperCase()}</p><Button className="gothic-button" disabled={busy} onClick={()=>act('gearbuy',{slot:i})}><Coins/>{gearPrice(character?.level??1,i)}<span>Purchase</span></Button></article>)}</div></section>;
  if(location==='Inventory')return <EquipmentInventory character={character} busy={busy} act={act}/>;
  return null;
}
function Chevron(){return <Plus size={14}/>;}
export function DailyReward({character,busy,onClaim}:{character:Character|null;busy:boolean;onClaim:()=>void}){
  return <section className="daily-section"><div><Gift/><div><h2>The gifts of eternal night</h2><p>Day {(character?.daily_streak ?? 0)+1} · Your next offering awaits.</p></div></div><Button className="gothic-button" disabled={busy} onClick={onClaim}>Claim daily reward<Sparkles/></Button></section>;
}