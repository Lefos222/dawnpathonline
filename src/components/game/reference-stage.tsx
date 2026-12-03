import { Currency } from './currency';
import { Droplets, Plus, Settings, Menu, X, Wine, Shield, Swords, Crosshair, FlaskConical, Rabbit, Skull, Users, Trophy, Mail, Backpack } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { referenceArt, referenceNavigation, art, locationArt } from '@/lib/game-assets';
import type { Character } from '@/lib/game-rules';
import { NpcDialogue } from './npc-dialogue';
import { useState } from 'react';

const navIcons: Record<string, typeof Wine> = {
  'The Inn': Wine,
  'Inventory': Backpack,
  'The Armory': Crosshair,
  'The Alchemist': FlaskConical,
  'The Stable': Rabbit,
  'Blood Arena': Swords,
  'Abyssal Catacombs': Skull,
  'The Coven': Users,
  'Hall of Fame': Trophy,
  'Mail': Mail,
  'The Sanctum': Shield,
};

type Props={ location:string; character:Character|null; characterArt:string; creation:boolean; signedIn:boolean; children?:ReactNode; creationChildren?:ReactNode; worldLayer?:ReactNode; onGo:(name:string)=>void; onCreation:()=>void; onSignIn:()=>void; onSettings:()=>void; onBoard:()=>void; onCloseCreation:()=>void;onRefill:()=>void;busy:boolean;title?:string };
export function ReferenceStage({location,character,characterArt,creation,signedIn,children,creationChildren,worldLayer,onGo,onCreation,onSignIn,onSettings,onBoard,onCloseCreation,onRefill,busy,title}:Props) {
  const [menuOpen,setMenuOpen]=useState(false);
  const go=(name:string)=>{setMenuOpen(false);onGo(name);};
  return <div className={`reference-stage ${creation?'reference-creating':''} ${menuOpen?'touch-menu-open':''}`}>
    {!creation&&<Button variant="ghost" className="touch-menu-toggle" aria-label={menuOpen?'Close game menu':'Open game menu'} aria-expanded={menuOpen} onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}<span>{menuOpen?'Close':'Menu'}</span></Button>}
    <aside className="reference-sidebar" aria-label="Game navigation">
      <Button variant="ghost" className="reference-logo-hit" aria-label="DAWN PATH Cathedral" onClick={()=>go('Cathedral')}>
        <img className="reference-mobile-logo" src={art.logo} alt="DAWN PATH"/>
        <span className="sidebar-brand-name">DAWN PATH</span>
      </Button>
      {creation ? <div className="reference-creation-links">
        <Button variant="ghost" className="clean-nav-item selected" aria-label="Character creation" onClick={onCreation}><Shield/><span>Create Hero</span></Button>
        <Button variant="ghost" className="clean-nav-item" aria-label="Characters" onClick={()=>go('The Sanctum')}><Users/><span>Sanctum</span></Button>
      </div> : <>
        <Button variant="ghost" className="reference-player" onClick={()=>character?onGo('Inventory'):onCreation()} aria-label={character?`Character ${character.name}`:'Character creation'}>
          <img className="reference-player-face" src={characterArt} alt={character?.class ?? 'Your character'}/>
          <div className="reference-player-data"><strong>{character?.name ?? 'WANDERER'}{character&&<span> · LV. {character.level}</span>}</strong>{character&&title&&<span className="reference-title">{title}</span>}<div><Currency amount={character?.gold??'—'}/><Currency kind="petals" amount={character?.bloodstones??'—'}/></div></div>
        </Button>
        <nav className="reference-nav">{referenceNavigation.map(n=>{
          const Icon = navIcons[n.name] ?? Shield;
          const label = n.name === 'The Alchemist' ? 'Magic Shop' : n.name === 'The Armory' ? 'Weapon Shop' : n.name === 'Abyssal Catacombs' ? 'Catacombs' : n.name;
          return <Button key={n.name} variant="ghost" className={`reference-nav-button clean-nav-item ${location===n.name?'selected':''}`} aria-label={n.name} title={n.name} onClick={()=>go(n.name)}><Icon className="nav-icon"/><span>{label}</span></Button>;
        })}</nav>
      </>}
    </aside>
    <main className={`reference-world ${location==='The Inn'&&!creation?'reference-inn':''}`}>
      {location==='The Inn'&&!creation?<picture className="inn-scene-picture"><source media="(max-width:600px)" srcSet={referenceArt.innMobile}/><img className="reference-world-art" src={referenceArt.inn} alt="The Inn gothic scene"/></picture>:<img key={creation?'creation':location} className={`reference-world-art ${locationArt[location]&&!creation?'generated-scene':''}`} src={creation?referenceArt.hub:locationArt[location]??referenceArt.hub} alt={`${location} gothic scene`}/>}
      <h1 className="sr-only">{creation?'Choose your name and character':location==='Cathedral'?'Choose your destiny':location}</h1>
      {!creation&&worldLayer}
      {creation ? creationChildren : <>
        {(locationArt[location]||location==='The Inn')&&<div className="location-title"><h2>{location==='The Alchemist'?'Magic Shop':location==='The Armory'?'Weapon Shop':location}</h2></div>}
        {location==='The Inn'&&<><Button variant="ghost" className="innkeeper-scene-hit" aria-label="Ask the Innkeeper for missions" onClick={onBoard}/><div className="reference-blood" aria-label={`Blood Energy ${character?.blood_energy??100} of 100`}><progress value={character?.blood_energy??100} max={100}/><div className="reference-blood-value">BLOOD {character?.blood_energy??100} / 100</div></div><Button variant="outline" className="blood-refill" aria-label="Refill 50 Blood" title="Two free refills reset daily at midnight UTC" disabled={busy||!character||character.blood_energy>50||character.refill_count>=2} onClick={onRefill}><Plus/><Droplets/>50 Blood <span>{Math.max(0,2-(character?.refill_count??0))}/2</span></Button></>}
        {location!=='Inventory'&&<NpcDialogue location={location} {...(location==='The Inn'?{onSpeak:onBoard}:{})}/>}
        {!signedIn&&location==='Cathedral'&&<Button className="reference-login gothic-button" onClick={onSignIn}>Continue with Google</Button>}
      </>}
      {children}
      <Button variant="ghost" className="reference-close" aria-label={creation?'Close character creation':'Return to Inn'} onClick={creation?onCloseCreation:()=>go('The Inn')}/>
    </main>
    <div className="reference-tools"><Button variant="ghost" size="icon" aria-label="Settings" title="Settings" onClick={onSettings}><Settings/></Button></div>
  </div>;
}