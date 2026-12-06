import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { gameAction } from '@/lib/game.functions';
import { Sword, Sparkles, Lock, ShoppingBag, ArrowUp, Check,Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { equipmentImage } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearRarity, shopEpoch, shopAvailable, shopSecondsRemaining, shopStock, backpackCapacity, catalogStatLabel, itemStatLabel, type Character } from '@/lib/game-rules';
import { Currency } from './currency';
// Server clock offset survives shop re-opens so the first frame already shows the real stock.
let cachedOffset:number|null=null;
export function EquipmentShop({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'gearbuy',payload:Record<string,number>)=>void}){
 const [selection,setSelection]=useState<number|null>(null);
 const [unlockedOnly,setUnlockedOnly]=useState(false);
 const [clock,setClock]=useState(()=>cachedOffset===null?0:Date.now()+cachedOffset);const [synchronized,setSynchronized]=useState(cachedOffset!==null);const call=useServerFn(gameAction);
 useEffect(()=>{let active=true;let offset=cachedOffset??0;const sync=async()=>{try{const response=await call({data:{action:'state',payload:{}}});if(active){offset=Date.parse(response.serverTime)-Date.now();cachedOffset=offset;setClock(Date.now()+offset);setSynchronized(true);}}catch{if(active)setSynchronized(false);}};void sync();const ticker=setInterval(()=>setClock(Date.now()+offset),1000);const resync=setInterval(()=>void sync(),30000);return()=>{active=false;clearInterval(ticker);clearInterval(resync);};},[call]);
 const epoch=shopEpoch(clock);const seconds=shopSecondsRemaining(clock);const isSold=(idx:number)=>character?.shop_epoch===epoch&&(character?.shop_sold??[]).includes(idx);
 const stock=!synchronized?[]:shopStock(gearCatalog.map((item,index)=>({item,index})).filter(({item,index})=>item.shop===location&&shopAvailable(index,epoch)),epoch);
 const visible=stock.filter(({item})=>!unlockedOnly||item.requiredLevel<=(character?.level??1));
 const selected=visible.find(({index})=>index===selection)??visible[0];
 const item=selected?.item;const index=selected?.index??0;const level=character?.level??1;const price=gearPrice(level,index);
 const sold=isSold(index);const locked=(item?.requiredLevel??1)>level;const full=(character?.inventory.length??0)>=backpackCapacity;
 const equipped=item?character?.equipment[item.slot]:null;
 const previewStats=item?catalogStatLabel(level,index):'';
 return <section className={`equipment-shop content-section ${location==='The Armory'?'forge-shop':'arcane-shop'}`}><div className="section-header"><div>{location==='The Armory'?<Sword/>:<Sparkles/>}<h2>{location==='The Armory'?'The Graveforger’s Collection':'Vesper’s Enchanted Relics'}</h2></div></div>
 <div className="shop-rotation"><span>Next shipment</span><strong>{synchronized?`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`:'—:—'}</strong></div>
  <div className="shop-ledger"><span>{character?.class??'Bloodwarrior'}</span><Currency amount={character?.gold??0}/><Button variant="ghost" size="icon" aria-label="Show unlocked equipment only" title="Unlocked equipment only" aria-pressed={unlockedOnly} onClick={()=>{setUnlockedOnly(!unlockedOnly);}}><Filter/></Button></div>
  <div className="merchant-layout"><div className="merchant-stock">{visible.map(({item,index})=><Button variant="ghost" key={index} className={`merchant-item rarity-${gearRarity(index)} ${selected?.index===index?'selected':''}`} aria-label={`Inspect ${item.name}`} onClick={()=>setSelection(index)}><img src={equipmentImage(item)} alt={item.name}/><span>{item.slot==='Off-Hand / Relic'?'Relic':item.slot}</span>{item.requiredLevel>level&&<Lock/>}{isSold(index)&&<Check/>}</Button>)}</div>
  {item&&<div className={`merchant-inspector rarity-${gearRarity(index)}`}><img src={equipmentImage(item)} alt={item.name}/><span className="item-rarity">{gearRarity(index)} · {item.slot}</span><h3>{item.name}</h3><p>Level {item.requiredLevel} · All classes</p><div className="gear-comparison"><strong>{previewStats}</strong>{equipped&&<small><ArrowUp/> Equipped: {itemStatLabel(equipped)}</small>}</div><Button className="gothic-button" disabled={!synchronized||busy||locked||sold||full||!character||price>(character?.gold??0)} onClick={()=>act('gearbuy',{slot:index,epoch})}>{locked?<Lock/>:<ShoppingBag/>}{locked?`Level ${item.requiredLevel}`:sold?'Awaiting shipment':full?'Backpack full':<><Currency amount={price}/>Purchase</>}</Button></div>}
  </div>
 </section>;
}