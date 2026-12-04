import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Droplets, Plus, Settings, Menu, X, Shield, Users, Sparkles, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { referenceArt, art, locationArt } from '@/lib/game-assets';
import type { Character } from '@/lib/game-rules';
import { NpcDialogue } from './npc-dialogue';
import { BloodMeter } from './blood-meter';
import { Currency } from './currency';
import { GameNav } from './game-nav';

const embers = ['one', 'two', 'three', 'four', 'five', 'six'];

type Props = { location: string; character: Character | null; characterArt: string; creation: boolean; signedIn: boolean; children?: ReactNode; creationChildren?: ReactNode; worldLayer?: ReactNode; onGo: (name: string, missions?: boolean) => void; onCreation: () => void; onSignIn: () => void; onSettings: () => void; onBoard: () => void; onCloseCreation: () => void; onRefill: () => void; busy: boolean; boardOpen?: boolean; title?: string };

export function ReferenceStage({ location, character, characterArt, creation, signedIn, children, creationChildren, worldLayer, onGo, onCreation, onSignIn, onSettings, onBoard, onCloseCreation, onRefill, busy, boardOpen = false, title }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [effectsOn, setEffectsOn] = useState(true);
  const go = (name: string) => { setMenuOpen(false); onGo(name); };

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);
  useEffect(() => { setMenuOpen(false); }, [location, creation]);

  return <div className={`reference-stage ${creation ? 'reference-creating' : ''} ${menuOpen ? 'menu-open' : ''} ${effectsOn ? '' : 'menu-effects-off'}`}>
    {!creation && <Button variant="ghost" className="touch-menu-toggle" aria-label={menuOpen ? 'Close game menu' : 'Open game menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}<span>{menuOpen ? 'Close' : 'Menu'}</span></Button>}
    {menuOpen && <button type="button" className="menu-scrim" aria-label="Close game menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`reference-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Game navigation">
      <div className="menu-ambient" aria-hidden="true">{embers.map(ember => <span className={`menu-ember ember-${ember}`} key={ember} />)}</div>
      <Button variant="ghost" className="reference-logo-hit menu-brand" aria-label="DAWN PATH Cathedral" onClick={() => go('Cathedral')}>
        <span className="brand-sigil"><img src={art.logo} alt="" /></span>
        <span className="brand-copy"><span className="brand-kicker">The eternal night</span><strong>DAWN PATH</strong></span>
        <span className="brand-rune" aria-hidden="true">ᛉ</span>
      </Button>
      <div className="gothic-divider" aria-hidden="true"><span /><i>◆</i><span /></div>
      {creation ? <div className="reference-creation-links">
        <Button variant="ghost" className="clean-nav-item selected" aria-label="Character creation" onClick={onCreation}><Shield /><span>Create Hero</span></Button>
        <Button variant="ghost" className="clean-nav-item" aria-label="Characters" onClick={() => go('The Sanctum')}><Users /><span>Sanctum</span></Button>
      </div> : <>
        <Button variant="ghost" className="reference-player player-card" onClick={() => character ? onGo('Inventory') : onCreation()} aria-label={character ? `Character ${character.name}` : 'Character creation'}>
          <span className="player-portrait">
            <img className="reference-player-face" src={characterArt} alt={character?.class ?? 'Your character'} />
            {character && <span className="player-level">{character.level}</span>}
          </span>
          <span className="reference-player-data">
            <span className="player-overline">{character?.class ?? 'Wanderer'}</span>
            <strong>{character?.name ?? 'WANDERER'}</strong>
            {character && title && <span className="reference-title">{title}</span>}
            <span className="player-currencies"><Currency amount={character?.gold ?? '—'} /><Currency kind="petals" amount={character?.bloodstones ?? '—'} /></span>
          </span>
        </Button>
        <GameNav location={location} boardOpen={boardOpen} onGo={(name, missions) => { setMenuOpen(false); onGo(name, missions); }} />
      </>}
      <footer className="menu-footer">
        <Button variant="ghost" className="effects-toggle" aria-label={effectsOn ? 'Disable menu effects' : 'Enable menu effects'} aria-pressed={effectsOn} title={effectsOn ? 'Disable menu effects' : 'Enable menu effects'} onClick={() => setEffectsOn(!effectsOn)}>{effectsOn ? <Sparkles /> : <Moon />}</Button>
        <Button variant="ghost" className="effects-toggle" aria-label="Settings" title="Settings" onClick={onSettings}><Settings /></Button>
      </footer>
    </aside>
    <main className={`reference-world ${location === 'The Inn' && !creation ? 'reference-inn' : ''}`}>
      {location === 'The Inn' && !creation ? <picture className="inn-scene-picture"><source media="(max-width:600px)" srcSet={referenceArt.innMobile} /><img className="reference-world-art" src={referenceArt.inn} alt="The Inn gothic scene" /></picture> : <img key={creation ? 'creation' : location} className={`reference-world-art ${(locationArt[location] || location === 'Skills') && !creation ? 'generated-scene' : ''}`} src={creation ? referenceArt.hub : location === 'Skills' ? locationArt['The Sanctum'] ?? referenceArt.hub : locationArt[location] ?? referenceArt.hub} alt={`${location} gothic scene`} />}
      <h1 className="sr-only">{creation ? 'Choose your name and character' : location === 'Cathedral' ? 'Choose your destiny' : location}</h1>
      {!creation && worldLayer}
      {creation ? creationChildren : <>
        {(locationArt[location] || location === 'The Inn') && <div className="location-title"><h2>{location === 'The Alchemist' ? 'Magic Shop' : location === 'The Armory' ? 'Weapon Shop' : location}</h2></div>}
        {character && <BloodMeter value={character.blood_energy ?? 100} />}
        {location === 'The Inn' && <><Button variant="ghost" className="innkeeper-scene-hit" aria-label="Ask the Innkeeper for missions" onClick={() => { onBoard(); }} /><Button variant="outline" className="blood-refill" aria-label="Refill 50 Blood" title="Two free refills reset daily at midnight UTC" disabled={busy || !character || character.blood_energy > 50 || character.refill_count >= 2} onClick={onRefill}><Plus /><Droplets />50 Blood <span>{Math.max(0, 2 - (character?.refill_count ?? 0))}/2</span></Button></>}
        {!['Inventory', 'Skills', 'Travel'].includes(location) && <NpcDialogue location={location} {...(location === 'The Inn' ? { onSpeak: onBoard } : {})} />}
        {!signedIn && location === 'Cathedral' && <Button className="reference-login gothic-button" onClick={onSignIn}>Continue with Google</Button>}
      </>}
      {children}
      <Button variant="ghost" className="reference-close" aria-label={creation ? 'Close character creation' : 'Return to Inn'} onClick={creation ? onCloseCreation : () => go('The Inn')} />
    </main>
  </div>;
}
