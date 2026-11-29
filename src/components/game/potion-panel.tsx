import { FlaskConical, ShoppingBag, Wine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { potionDefinitions,potionBonus,potionPrice,type Character } from '@/lib/game-rules';
import { potionArt } from '@/lib/adventure-assets';
import { Currency } from './currency';
export function PotionPanel({character,busy,act}:{character:Character;busy:boolean;act:(action:'potionbuy'|'potionuse',payload:Record<string,string>)=>void}){
 return <section className="potion-screen"><div className="section-header"><div><FlaskConical/><h2>The Elixir Cabinet</h2></div><Currency amount={character.gold}/></div><div className="potion-grid">{potionDefinitions.map(p=>{const qty=character.potion_inventory?.[p.stat]??0;const buff=character.potion_buffs?.[p.stat];return <article className="potion-card" key={p.stat}><img src={potionArt[p.stat]} alt={p.name}/><h3>{p.name}</h3><p>+{potionBonus(character.level)} {p.stat.toUpperCase()} · 3 battles</p><small>{qty} / 5 bottles{buff&&buff.remaining>0?` · Active: ${buff.remaining} battles`:''}</small><Button className="gothic-button" disabled={busy||qty>=5||character.gold<potionPrice(character.level)} onClick={()=>act('potionbuy',{stat:p.stat})}><ShoppingBag/><Currency amount={potionPrice(character.level)}/></Button><Button variant="outline" disabled={busy||qty<1||!!character.activity||(buff?.remaining??0)>0} onClick={()=>act('potionuse',{stat:p.stat})}><Wine/>Drink</Button></article>;})}</div></section>;
}
