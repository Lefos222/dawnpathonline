import { useState } from 'react';
import { Sword, Wind, WandSparkles, Heart, Clover, BookOpen, Crosshair, Zap, Shield, ShieldCheck, Target, Droplets, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { classPrimaryStats, statDefinitions, attributeCost, xpRequired, type Character } from '@/lib/game-rules';
import { characterPortrait } from '@/lib/game-assets';
import { Currency } from './currency';
const statIcons=[Sword,Wind,WandSparkles,Heart,Clover,BookOpen,Crosshair,Zap,Shield,ShieldCheck,Target,Droplets];
export function AttributePanel({character,busy,act}:{character:Character;busy:boolean;act:(action:'attribute'|'point',payload:Record<string,string>)=>void}){
 const [mode,setMode]=useState<'attribute'|'point'>('attribute');
 return <section className="attribute-screen content-section"><div className="attribute-identity"><img src={characterPortrait(character.class,character.gender)} alt={character.name}/><div><h2>{character.name}</h2><p>{character.class} · Level {character.level}</p><progress value={character.xp} max={xpRequired(character.level)}/><small>{character.xp} / {xpRequired(character.level)} XP</small></div></div>
 <div className="attribute-tools"><div className="collection-tabs" role="tablist" aria-label="Training currency"><Button variant="ghost" role="tab" aria-selected={mode==='attribute'} onClick={()=>setMode('attribute')}><Currency amount={character.gold}/></Button><Button variant="ghost" role="tab" aria-selected={mode==='point'} onClick={()=>setMode('point')}><Sparkles/>{character.attribute_points} points</Button></div></div>
 <div className="stat-grid">{statDefinitions.map((stat,i)=>{const Icon=statIcons[i]??Shield;const cost=attributeCost(character.bought[stat.key]??0);return <div className={`stat-training ${classPrimaryStats[character.class]?.includes(stat.key)?'class-affinity':''}`} key={stat.key}><Icon/><div><span>{stat.name}</span><small>{stat.effect}</small></div><strong>{character.attributes[stat.key]??10}{(character.potion_buffs?.[stat.key]?.remaining??0)>0&&<small className="active-potion-bonus">+{character.potion_buffs[stat.key]?.bonus}</small>}</strong><Button variant="outline" className="attribute-buy" aria-label={`Train ${stat.name}`} title={mode==='point'?'Use one attribute point':`Train for ${cost} Gold`} disabled={busy||(mode==='point'?character.attribute_points<1:character.gold<cost)} onClick={()=>act(mode,{attribute:stat.key})}><Plus/><span className="train-label">Train</span>{mode==='point'?<Sparkles/>:<Currency amount={cost}/>}</Button></div>;})}</div>
 </section>;
}