import { useState } from 'react';
import { Sword, Sparkles, Lock, ShoppingBag, ArrowUp, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { equipmentImage } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearBonus, gearRarity, type Character } from '@/lib/game-rules';
import { Currency } from './currency';
export function EquipmentShop({location,character,busy,act}:{location:string;character:Character|null;busy:boolean;act:(action:'gearbuy',payload:Record<string,number>)=>void}){
 const [tier,setTier]=useState(0);const [selection,setSelection]=useState<number|null>(null);
 const collection=gearCatalog.map((item,index)=>({item,index})).filter(({item})=>item.class===(character?.class??'Bloodwarrior')&&item.shop===location&&item.tier===tier);
 const selected=collection.find(({index})=>index===selection)??collection[0];
 const item=selected?.item;const index=selected?.index??0;const level=character?.level??1;const price=gearPrice(level,index);
 const sold=character?.shop_sold.includes(index)??false;const locked=(item?.requiredLevel??1)>level;const full=(character?.inventory.length??0)>=15;
 const equipped=item?character?.equipment[item.slot]:null;
 return <section className="equipment-shop content-section"><div className="section-header"><div>{location==='The Armory'?<Sword/>:<Sparkles/>}<h2>{location==='The Armory'?'The Graveforger’s Collection':'Vesper’s Enchanted Relics'}</h2></div></div>
  <div className="shop-ledger"><span>{character?.class??'Bloodwarrior'}</span><Currency amount={character?.gold??0}/></div>
  <div className="collection-tabs" role="tablist" aria-label="Equipment tier">{['Initiate','Adept','Elder','Sovereign'].map((name,i)=><Button variant="ghost" role="tab" aria-selected={tier===i} key={name} onClick={()=>{setTier(i);setSelection(null);}}>{name}<small>Lv. {[1,5,12,25][i]}</small></Button>)}</div>
  <div className="merchant-layout"><div className="merchant-stock">{collection.map(({item,index})=><Button variant="ghost" key={index} className={`merchant-item rarity-${gearRarity(index)} ${selected?.index===index?'selected':''}`} aria-label={`Inspect ${item.name}`} onClick={()=>setSelection(index)}><img src={equipmentImage(item)} alt={item.name}/><span>{item.slot==='Off-Hand / Relic'?'Relic':item.slot}</span>{item.requiredLevel>level&&<Lock/>}{character?.shop_sold.includes(index)&&<Check/>}</Button>)}</div>
  {item&&<div className={`merchant-inspector rarity-${gearRarity(index)}`}><img src={equipmentImage(item)} alt={item.name}/><span className="item-rarity">{gearRarity(index)} · {item.slot}</span><h3>{item.name}</h3><p>Level {item.requiredLevel} · {item.class}</p><div className="gear-comparison"><strong>+{gearBonus(level,index)} {item.stat.toUpperCase()}</strong>{equipped&&<small><ArrowUp/> Equipped: +{equipped.bonus} {(equipped.stat??'str').toUpperCase()}</small>}</div><Button className="gothic-button" disabled={busy||locked||sold||full||!character||price>(character?.gold??0)} onClick={()=>act('gearbuy',{slot:index})}>{locked?<Lock/>:<ShoppingBag/>}{locked?`Level ${item.requiredLevel}`:sold?'Restocks tomorrow':full?'Backpack full':<><Currency amount={price}/>Purchase</>}</Button></div>}
  </div>
 </section>;
}