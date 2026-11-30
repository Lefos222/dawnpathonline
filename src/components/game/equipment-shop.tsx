import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { gameAction } from '@/lib/game.functions';
import { Sword, Sparkles, Lock, ShoppingBag, ArrowUp, Check,ChevronLeft,ChevronRight,Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { equipmentImage } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearBonus, gearRarity, shopEpoch, shopAvailable, shopSecondsRemaining, type Character } from '@/lib/game-rules';
import { Currency } from './currency';
export function EquipmentShop({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'gearbuy',payload:Record<string,number>)=>void}){
 const [selection,setSelection]=useState<number|null>(null);
 const [page,setPage]=useState(0);const [unlockedOnly,setUnlockedOnly]=useState(false);
 const [clock,setClock]=useState(0);const [synchronized,setSynchronized]=useState(false);const call=useServerFn(gameAction);
 useEffect(()=>{let active=true;let offset=0;const sync=async()=>{try{const response=await call({data:{action:'state',payload:{}}});if(active){offset=Date.parse(response.serverTime)-Date.now();setClock(Date.now()+offset);setSynchronized(true);}}catch{if(active)setSynchronized(false);}};void sync();const ticker=setInterval(()=>setClock(Date.now()+offset),1000);const resync=setInterval(()=>void sync(),30000);return()=>{active=false;clearInterval(ticker);clearInterval(resync);};},[call]);
 const epoch=shopEpoch(clock);const seconds=shopSecondsRemaining(clock);const isSold=(idx:number)=>character?.shop_epoch===epoch&&(character?.shop_sold??[]).includes(idx);
 const collection=gearCatalog.map((item,index)=>({item,index})).filter(({item,index})=>item.class===(character?.class??'Bloodwarrior')&&item.shop===location&&shopAvailable(index,epoch)&&(!unlockedOnly||item.requiredLevel<=(character?.level??1)));
 const pages=Math.max(1,Math.ceil(collection.length/6));const currentPage=Math.min(page,pages-1);const visible=collection.slice(currentPage*6,currentPage*6+6);
 const selected=visible.find(({index})=>index===selection)??visible[0];
 const item=selected?.item;const index=selected?.index??0;const level=character?.level??1;const price=gearPrice(level,index);
 const sold=isSold(index);const locked=(item?.requiredLevel??1)>level;const full=(character?.inventory.length??0)>=15;
 const equipped=item?character?.equipment[item.slot]:null;
 return <section className={`equipment-shop content-section ${location==='The Armory'?'forge-shop':'arcane-shop'}`}><div className="section-header"><div>{location==='The Armory'?<Sword/>:<Sparkles/>}<h2>{location==='The Armory'?'The Graveforger’s Collection':'Vesper’s Enchanted Relics'}</h2></div></div>
 <div className="shop-rotation"><span>Next shipment</span><strong>{synchronized?`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`:'—:—'}</strong></div>
  <div className="shop-ledger"><span>{character?.class??'Bloodwarrior'}</span><Currency amount={character?.gold??0}/><Button variant="ghost" size="icon" aria-label="Show unlocked equipment only" title="Unlocked equipment only" aria-pressed={unlockedOnly} onClick={()=>{setUnlockedOnly(!unlockedOnly);setPage(0);}}><Filter/></Button></div>
  <div className="merchant-layout"><div className="merchant-stock">{visible.map(({item,index})=><Button variant="ghost" key={index} className={`merchant-item rarity-${gearRarity(index)} ${selected?.index===index?'selected':''}`} aria-label={`Inspect ${item.name}`} onClick={()=>setSelection(index)}><img src={equipmentImage(item)} alt={item.name}/><span>{item.slot==='Off-Hand / Relic'?'Relic':item.slot}</span>{item.requiredLevel>level&&<Lock/>}{isSold(index)&&<Check/>}</Button>)}</div>
  {item&&<div className={`merchant-inspector rarity-${gearRarity(index)}`}><img src={equipmentImage(item)} alt={item.name}/><span className="item-rarity">{gearRarity(index)} · {item.slot}</span><h3>{item.name}</h3><p>Level {item.requiredLevel} · {item.class}</p><div className="gear-comparison"><strong>+{gearBonus(level,index)} {item.stat.toUpperCase()}</strong>{equipped&&<small><ArrowUp/> Equipped: +{equipped.bonus} {(equipped.stat??'str').toUpperCase()}</small>}</div><Button className="gothic-button" disabled={!synchronized||busy||locked||sold||full||!character||price>(character?.gold??0)} onClick={()=>act('gearbuy',{slot:index,epoch})}>{locked?<Lock/>:<ShoppingBag/>}{locked?`Level ${item.requiredLevel}`:sold?'Awaiting shipment':full?'Backpack full':<><Currency amount={price}/>Purchase</>}</Button></div>}
  </div>
  <div className="item-pagination"><Button variant="ghost" size="icon" aria-label="Previous equipment page" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}><ChevronLeft/></Button><span>{currentPage+1} / {pages}</span><Button variant="ghost" size="icon" aria-label="Next equipment page" disabled={currentPage>=pages-1} onClick={()=>setPage(currentPage+1)}><ChevronRight/></Button></div>
 </section>;
}