import { useState } from 'react';
import { EquipmentShop } from './equipment-shop';
import { Currency } from './currency';
import { Button } from '@/components/ui/button';
import { Coins, Flame, Swords, Sparkles, Lock, ChevronLeft, ChevronRight, ScrollText, Clock } from 'lucide-react';
import { gearImages, monsters } from '@/lib/game-assets';
import { gearCatalog, gearPrice, gearRarity, huntRules, type Character } from '@/lib/game-rules';
import { ArenaPanel } from './arena-panel';
import { WorldChat } from './world-chat';
import { PotionPanel } from './potion-panel';
import { SocialPanel } from './social-panel';
import { dungeonRegions } from '@/lib/inn-rules';
import { BestiaryPanel } from './bestiary-panel';
import { catacombCountdown, catacombSecondsLeft } from '@/lib/catacomb-cooldown';
export function WorldPanel({location,character,busy,act,userId,onSignIn,now,onGo,title,onTitle}:{location:string;character:Character|null;busy:boolean;act:(action:'gearbuy'|'hunt'|'arena'|'potionbuy'|'potionuse'|'guildcreate'|'guildjoin'|'guildleave'|'guildupgrade'|'mailsend'|'mailread'|'maildelete',payload:Record<string,string|number|boolean>)=>Promise<void>;userId:string|null;onSignIn:()=>void;now:number;onGo:(name:string)=>void;title:string;onTitle:(title:string)=>void}){
 const [floor,setFloor]=useState(0);
 const [shopTab,setShopTab]=useState('equipment');
 const [dungeonTab,setDungeonTab]=useState<'hunts'|'bestiary'>('hunts');
 const catacombRest=now?catacombSecondsLeft(now):0;
 if(location==='Blood Arena')return <ArenaPanel character={character} busy={busy} act={act} now={now}/>;
 if(location==='The Alchemist')return <><div className="magic-shop-tabs collection-tabs"><Button variant="ghost" aria-pressed={shopTab==='equipment'} onClick={()=>setShopTab('equipment')}><Sparkles/>Equipment</Button><Button variant="ghost" aria-pressed={shopTab==='potions'} onClick={()=>setShopTab('potions')}><Flame/>Potions</Button></div>{shopTab==='potions'&&character?<PotionPanel character={character} busy={busy} act={act}/>:<EquipmentShop location={location} character={character} busy={busy} act={act}/>}</>;
 if(location==='Abyssal Catacombs')return <section className="content-section dungeon-screen"><div className="section-header"><div><Swords/><h2>Descent into the Abyss</h2></div></div><div className="collection-tabs" role="tablist" aria-label="Dungeon views"><Button variant="ghost" role="tab" aria-selected={dungeonTab==='hunts'} onClick={()=>setDungeonTab('hunts')}><Swords/>Hunts</Button><Button variant="ghost" role="tab" aria-selected={dungeonTab==='bestiary'} onClick={()=>setDungeonTab('bestiary')}><ScrollText/>Bestiary</Button></div>{catacombRest>0&&<p className="catacomb-rest" role="status"><Clock/>The dead are still resting — next fight in {catacombCountdown(catacombRest)}</p>}{dungeonTab==='bestiary'?<BestiaryPanel character={character} busy={busy} act={act}/>:<><div className="dungeon-floors"><Button variant="ghost" size="icon" aria-label="Previous dungeon floor" disabled={floor===0} onClick={()=>setFloor(floor-1)}><ChevronLeft/></Button><span>{dungeonRegions[floor]}<small>Level {1+floor*3} · {floor+1}/{dungeonRegions.length}</small></span><Button variant="ghost" size="icon" aria-label="Next dungeon floor" disabled={floor===dungeonRegions.length-1} onClick={()=>setFloor(floor+1)}><ChevronRight/></Button></div><div className="monster-grid">{monsters.slice(floor*3,floor*3+3).map((m,j)=>{const i=floor*3+j;const rules=huntRules(character?.level??1,i);const locked=(character?.level??1)<rules.requiredLevel;return <article className="monster-card" key={m.name}><img src={m.image} alt={m.name}/><div><h3>{m.name}</h3><p>{Math.floor(rules.seconds/60)}m {rules.seconds%60}s · Level {rules.requiredLevel}</p><div className="monster-rewards"><Currency amount={Math.floor(rules.gold*(character?.race==='Human'?1.03:1))}/><span><Sparkles/>{rules.xp}</span><span><Flame/>{rules.energy}</span></div><Button className="gothic-button" disabled={busy||!!character?.activity||locked||catacombRest>0||(character?.blood_energy??0)<rules.energy} onClick={()=>act('hunt',{slot:i})}>{locked?<Lock/>:catacombRest>0?<Clock/>:<Swords/>}{locked?`Level ${rules.requiredLevel}`:catacombRest>0?`Rest ${catacombCountdown(catacombRest)}`:'Hunt'}</Button></div></article>;})}</div></>}</section>;
 if(['The Coven','Mail','Hall of Fame'].includes(location)&&character)return <SocialPanel key={location} location={location} character={character} busy={busy} act={act} onGo={onGo} title={title} onTitle={onTitle}/>;
 return null;
}