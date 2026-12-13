import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { gameAction } from '@/lib/game.functions';
import { Sword, Sparkles, ShoppingBag, ArrowUp, Check, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { equipmentImage } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearPetals, gearRarity, fineGearLevel, shopSells, shopEpoch, shopAvailable, shopSecondsRemaining, shopStock, shopSeed, shopShipmentPetals, backpackCapacity, catalogStatLabel, itemStatLabel, type Character } from '@/lib/game-rules';
import { Currency } from './currency';
// Server clock offset survives shop re-opens so the first frame already shows the real stock.
let cachedOffset:number|null=null;
export function EquipmentShop({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'gearbuy'|'shopship',payload:Record<string,number>)=>void}){
 const [selection,setSelection]=useState<number|null>(null);
 const [clock,setClock]=useState(()=>cachedOffset===null?0:Date.now()+cachedOffset);const [synchronized,setSynchronized]=useState(cachedOffset!==null);const call=useServerFn(gameAction);
 useEffect(()=>{let active=true;let offset=cachedOffset??0;const sync=async()=>{try{const response=await call({data:{action:'state',payload:{}}});if(active){offset=Date.parse(response.serverTime)-Date.now();cachedOffset=offset;setClock(Date.now()+offset);setSynchronized(true);}}catch{if(active)setSynchronized(false);}};void sync();const ticker=setInterval(()=>setClock(Date.now()+offset),1000);const resync=setInterval(()=>void sync(),30000);return()=>{active=false;clearInterval(ticker);clearInterval(resync);};},[call]);
 const epoch=shopEpoch(clock);const seconds=shopSecondsRemaining(clock);const isSold=(idx:number)=>character?.shop_epoch===epoch&&(character?.shop_sold??[]).includes(idx);
 const shipments=character?.shop_epoch===epoch?(character?.shop_reroll??0):0;const seed=shopSeed(epoch,shipments);
 const stock=!synchronized?[]:shopStock(gearCatalog.map((item,index)=>({item,index})).filter(({item,index})=>item.shop===location&&shopAvailable(index,seed)&&shopSells(character?.level??1,index)),seed);
 const visible=stock;
 const selected=visible.find(({index})=>index===selection)??visible[0];
 const item=selected?.item;const index=selected?.index??0;const level=character?.level??1;const price=gearPrice(level,index);const petals=item?gearPetals(seed,index):0;
 const sold=isSold(index);const full=(character?.inventory.length??0)>=backpackCapacity;
 const equipped=item?character?.equipment[item.slot]:null;
 const previewStats=item?catalogStatLabel(level,index):'';
 return <section className={`equipment-shop content-section ${location==='The Armory'?'forge-shop':'arcane-shop'}`}><div className="section-header"><div>{location==='The Armory'?<Sword/>:<Sparkles/>}<h2>{location==='The Armory'?'The Graveforger’s Collection':'Vesper’s Enchanted Relics'}</h2></div></div>
 <div className="shop-rotation"><span>Next shipment</span><strong>{synchronized?`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`:'—:—'}</strong><Button className="gothic-button shop-ship" aria-label="Bring a new shipment for 1 Petal" disabled={!synchronized||busy||!character||(character?.bloodstones??0)<shopShipmentPetals} onClick={()=>act('shopship',{})}><RefreshCw/>New shipment<Currency kind="petals" amount={shopShipmentPetals}/></Button></div>
  <div className="shop-ledger"><span>{character?.class??'Bloodwarrior'}</span><Currency amount={character?.gold??0}/><span className="shop-level">Forged for level {level}{level<fineGearLevel?` · Rare and Epic from level ${fineGearLevel}`:' · Rare and Epic in stock'}</span></div>
  <div className="merchant-layout"><div className="merchant-stock">{visible.map(({item,index})=><Button variant="ghost" key={index} className={`merchant-item rarity-${gearRarity(index)} ${selected?.index===index?'selected':''}`} aria-label={`Inspect ${item.name}`} onClick={()=>setSelection(index)}><img src={equipmentImage(item)} alt={item.name}/><span>{item.slot==='Off-Hand / Relic'?'Relic':item.slot}</span>{gearPetals(seed,index)>0&&<em className="merchant-petals"><Currency kind="petals" amount={gearPetals(seed,index)}/></em>}{isSold(index)&&<Check/>}</Button>)}</div>
  {item&&<div className={`merchant-inspector rarity-${gearRarity(index)}`}><img src={equipmentImage(item)} alt={item.name}/><span className="item-rarity">{gearRarity(index)} · {item.slot}</span><h3>{item.name}</h3><p>Level {level} · All classes</p><div className="gear-comparison"><strong>{previewStats}</strong>{equipped&&<small><ArrowUp/> Equipped: {itemStatLabel(equipped)}</small>}</div><Button className="gothic-button" disabled={!synchronized||busy||sold||full||!character||price>(character?.gold??0)||petals>(character?.bloodstones??0)} onClick={()=>act('gearbuy',{slot:index,epoch,reroll:shipments})}><ShoppingBag/>{sold?'Awaiting shipment':full?'Backpack full':<><Currency amount={price}/>{petals>0&&<Currency kind="petals" amount={petals}/>}Purchase</>}</Button></div>}
  </div>
 </section>;
}