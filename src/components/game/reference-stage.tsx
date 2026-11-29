import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { referenceArt, referenceNavigation, art } from '@/lib/game-assets';
import type { Character } from '@/lib/game-rules';
import { Backpack, Castle, Coins, Gem, Settings, Shield, Volume2, VolumeX, X } from 'lucide-react';

type Props={ location:string; character:Character|null; characterArt:string; creation:boolean; signedIn:boolean; sound:boolean; children?:ReactNode; onGo:(name:string)=>void; onCreation:()=>void; onSignIn:()=>void; onSettings:()=>void; onSound:()=>void; onBoard:()=>void; onCloseCreation:()=>void };
export function ReferenceStage({location,character,characterArt,creation,signedIn,sound,children,onGo,onCreation,onSignIn,onSettings,onSound,onBoard,onCloseCreation}:Props) {
  return <div className={`reference-stage ${creation?'reference-creating':''}`}>
    <aside className="reference-sidebar" aria-label="Game navigation">
      <img className="reference-sidebar-art" src={creation?referenceArt.creationSidebar:referenceArt.sidebar} alt=""/>
      <Button variant="ghost" className="reference-logo-hit" aria-label="DAWN PATH Cathedral" onClick={()=>onGo('Cathedral')}><img className="reference-mobile-logo" src={art.logo} alt="DAWN PATH"/></Button>
      {creation ? <div className="reference-creation-links"><Button variant="ghost" aria-label="Character creation" onClick={onCreation}/><Button variant="ghost" aria-label="Characters" onClick={()=>onGo('The Sanctum')}/></div> : <>
        <Button variant="ghost" className="reference-player" onClick={()=>character?onGo('The Sanctum'):onCreation()} aria-label={character?`Character ${character.name}`:'Character creation'}>
          <img className="reference-player-frame" src={referenceArt.player} alt=""/>
          <img className="reference-player-face" src={characterArt} alt={character?.class ?? 'Your character'}/>
          <div className="reference-player-data"><strong>{character?.name ?? 'WANDERER'}{character&&<span> · LV. {character.level}</span>}</strong><div><span><SkullCoin/>{character?.gold.toLocaleString()??'—'}</span><span><Gem/>{character?.bloodstones??'—'}</span></div></div>
        </Button>
        <nav className="reference-nav">{referenceNavigation.map(n=><Button key={n.name} variant="ghost" className={`reference-nav-button ${location===n.name?'selected':''}`} aria-label={n.name} title={n.name} onClick={()=>onGo(n.name)}><img src={n.image} alt=""/></Button>)}</nav>
      </>}
    </aside>
    <main className="reference-world">
      <img className="reference-world-art" src={location==='The Inn'&&!creation?referenceArt.inn:referenceArt.hub} alt={location==='The Inn'&&!creation?'The Inn — your supplied gothic tavern scene':'Cathedral Hub — your supplied moonlit gothic scene'}/>
      <h1 className="sr-only">{creation?'Choose your name and character':location==='Cathedral'?'Choose your destiny':location}</h1>
      {creation ? children : <>
        {location==='The Inn'&&<Button variant="ghost" className="innkeeper-hotspot" aria-label="Speak to the Innkeeper" title="Speak to the Innkeeper" onClick={onBoard}/>}
        {location==='The Inn'&&<div className="reference-blood" aria-label={`Blood Energy ${character?.blood_energy??100} of 100`}><img src={referenceArt.blood} alt=""/><div className="reference-blood-value">BLOOD {character?.blood_energy??100} / 100</div></div>}
        {!signedIn&&<Button className="reference-login gothic-button" onClick={onSignIn}>Continue with Google</Button>}
      </>}
      <Button variant="ghost" className="reference-close" aria-label={creation?'Close character creation':'Return to Cathedral'} onClick={creation?onCloseCreation:()=>onGo('Cathedral')}/>
    </main>
    <div className="reference-tools"><Button variant="ghost" size="icon" aria-label="Cathedral" title="Cathedral" onClick={()=>onGo('Cathedral')}><Castle/></Button><Button variant="ghost" size="icon" aria-label="Character creation" title="Character creation" onClick={onCreation}><Shield/></Button><Button variant="ghost" size="icon" aria-label="Inventory" title="Inventory" onClick={()=>onGo('Inventory')}><Backpack/></Button><Button variant="ghost" size="icon" aria-label="Settings" title="Settings" onClick={onSettings}><Settings/></Button><Button variant="ghost" size="icon" aria-label={sound?'Mute audio':'Enable audio'} title={sound?'Mute audio':'Enable audio'} onClick={onSound}>{sound?<Volume2/>:<VolumeX/>}</Button></div>
  </div>;
}
function SkullCoin(){return <Coins/>;}