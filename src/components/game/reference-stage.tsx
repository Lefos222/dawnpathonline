import { RoomLife, livingRooms } from './room-life';
import wingsLogo from '@/assets/menu-gothic/dawnpath-wings.webp.asset.json';
import { useEffect, useState } from 'react';
import { gateArt } from '@/lib/gate-art';
import type { ReactNode } from 'react';
import { Menu, X, Shield, Users, ChevronRight } from 'lucide-react';
import { menuIcons } from '@/lib/menu-assets';
import { xpShare, type Character } from '@/lib/game-rules';
import { Button } from '@/components/ui/button';
import { referenceArt, referenceNavigation, art, locationArt } from '@/lib/game-assets';

import { NpcDialogue } from './npc-dialogue';
import { BloodMeter } from './blood-meter';
import { Currency } from './currency';
import { castleArt } from '@/lib/castle-assets';
import { innHall, wheelRoom, repaintedRooms, paintedKeepers } from '@/lib/room-art';

/** Rooms painted as an empty stage, with their figures and buildings layered on top. */
const stagedRooms: Record<string, string> = { 'The Inn': innHall.wide, 'The Castle': castleArt.grounds, 'Wheel of Fate': wheelRoom };


const embers = ['one', 'two', 'three', 'four', 'five', 'six'];

type Props = { location: string; character: Character | null; characterArt: string; creation: boolean; signedIn: boolean; children?: ReactNode; creationChildren?: ReactNode; worldLayer?: ReactNode; onGo: (name: string) => void; onCreation: () => void; onSignIn: () => void; onSettings: () => void; onCloseCreation: () => void; onRefill: () => void; busy: boolean; title?: string; effects?: boolean; alerts?: string[] };

export function ReferenceStage({ location, character, characterArt, creation, signedIn, children, creationChildren, worldLayer, onGo, onCreation, onSignIn, onSettings, onCloseCreation, onRefill, busy, title, effects = true, alerts = [] }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const effectsOn = effects;
  const go = (name: string) => { setMenuOpen(false); onGo(name); };

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);
  useEffect(() => { setMenuOpen(false); }, [location, creation]);

  return <div className={`reference-stage ${creation ? 'reference-creating' : ''} ${menuOpen ? 'menu-open' : ''} ${effectsOn ? '' : 'menu-effects-off'}`}>
    {!creation && <Button variant="ghost" className="touch-menu-toggle" aria-label={menuOpen ? 'Close game menu' : 'Open game menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}<span>{menuOpen ? 'Close' : 'Menu'}</span></Button>}
    {!creation && character && <div className="phone-bar">
      <span className="phone-bar-purse"><Currency amount={character.gold} /><Currency kind="petals" amount={character.bloodstones} />{character.hearts !== undefined && <Currency kind="hearts" amount={character.hearts} />}</span>
      <Button variant="ghost" className="phone-bar-hero" aria-label={`Open ${character.name}'s inventory`} onClick={() => go('Inventory')}><img src={characterArt} alt="" /><b>{character.level}</b></Button>
    </div>}
    {menuOpen && <button type="button" className="menu-scrim" aria-label="Close game menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`reference-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Game navigation">
      <div className="menu-ambient" aria-hidden="true">{embers.map(ember => <span className={`menu-ember ember-${ember}`} key={ember} />)}</div>
      <Button variant="ghost" className="reference-logo-hit menu-brand" aria-label="DAWN PATH Cathedral" onClick={() => go('Cathedral')}>
        <img className="brand-wings" src={wingsLogo.url} alt="" />
      </Button>
      <div className="gothic-divider" aria-hidden="true"><span /><i>◆</i><span /></div>
      {creation ? <div className="reference-creation-links">
        <Button variant="ghost" className="clean-nav-item selected" aria-label="Character creation" onClick={onCreation}><Shield /><span>Create Hero</span></Button>
        <Button variant="ghost" className="clean-nav-item" aria-label="Characters" onClick={() => go('The Sanctum')}><Users /><span>Sanctum</span></Button>
      </div> : <>
        <Button variant="ghost" className="reference-player player-card" onClick={() => { setMenuOpen(false); if (character) onGo('Inventory'); else onCreation(); }} aria-label={character ? `Character ${character.name}` : 'Character creation'}>
          <span className="player-portrait">
            <img className="reference-player-face" src={characterArt} alt={character?.class ?? 'Your character'} />
            {character && <span className="player-level">{character.level}</span>}
          </span>
          <span className="reference-player-data">
            <span className="player-overline">{character?.class ?? 'Wanderer'}</span>
            <strong>{character?.name ?? 'WANDERER'}</strong>
            {character && title && <span className="reference-title">{title}</span>}
          </span>
          {character && <span className="player-xp" role="img" aria-label={`Level ${character.level}, ${Math.round(xpShare(character.xp, character.level) * 100)}% of the way to the next`}><span className="player-xp-label"><b>Level {character.level}</b><small>{Math.round(xpShare(character.xp, character.level) * 100)}%</small></span><span className="player-xp-track"><i style={{ width: `${xpShare(character.xp, character.level) * 100}%` }} /></span></span>}
          <span className="player-currencies"><Currency amount={character?.gold ?? '—'} /><Currency kind="petals" amount={character?.bloodstones ?? '—'} />{character?.hearts !== undefined && <Currency kind="hearts" amount={character.hearts} />}</span>
        </Button>
        <div className="nav-heading"><span>Realm navigation</span><span className="nav-heading-line" /></div>
        <nav className="reference-nav" aria-label="Realm destinations">{referenceNavigation.map(n => {
          const label = n.name === 'The Alchemist' ? 'Magic Shop' : n.name === 'The Armory' ? 'Weapon Shop' : n.name === 'Abyssal Catacombs' ? 'Catacombs' : n.name === 'The Castle' ? 'Castle' : n.name === 'The Gemwright' ? 'Gemwright' : n.name;
          return <Button key={n.name} variant="ghost" className={`reference-nav-button clean-nav-item ${location === n.name ? 'selected' : ''} ${(n.name === 'The Hooded One' || alerts.includes(n.name)) && location !== n.name ? 'has-surprise' : ''}`} aria-label={n.name} title={n.name} onClick={() => go(n.name)}><img className="nav-art" src={menuIcons[n.name] ?? menuIcons['Cathedral']} alt="" width={128} height={128} /><span className="link-label">{label}</span><ChevronRight className="nav-arrow" aria-hidden="true" /></Button>;
        })}</nav>
      </>}
      <footer className="menu-footer">
        <Button variant="ghost" className="settings-entry" aria-label="Settings" onClick={() => { setMenuOpen(false); onSettings(); }}><img src={menuIcons['Settings']} alt="" width={128} height={128} /><span>Settings</span></Button>
      </footer>
    </aside>
    <main className={`reference-world ${!creation && stagedRooms[location] ? `reference-staged staged-${location === 'The Inn' ? 'tavern' : location === 'The Castle' ? 'castle' : 'wheel'}` : ''}`}>
      <div className="scene-stage">
        <img key={creation ? 'creation' : location} fetchPriority="high" width={1792} height={1008} className={`reference-world-art ${(locationArt[location] || stagedRooms[location] || repaintedRooms[location]) && !creation ? 'generated-scene' : ''} ${!creation && paintedKeepers.includes(location) ? 'repainted-scene' : ''}`} src={creation ? gateArt.wide : stagedRooms[location] ?? repaintedRooms[location] ?? locationArt[location] ?? gateArt.wide} alt={`${location} gothic scene`} />
        {!creation && location === 'The Inn' && <img className="reference-world-art generated-scene tavern-tall-art" width={1024} height={1536} fetchPriority="high" src={innHall.tall} alt="" />}
        {!creation && livingRooms.includes(location) && <div className="room-plane" key={`life-${location}`}><RoomLife scene={location} /></div>}
        {!creation && location === 'The Castle' && <img className="reference-world-art generated-scene castle-tall-art" src={castleArt.groundsTall} alt="" />}
        <h1 className="sr-only">{creation ? 'Choose your name and character' : location}</h1>
        {!creation && worldLayer}
        {creation ? creationChildren : <>
          {(locationArt[location] || stagedRooms[location] || repaintedRooms[location]) && <div key={location} className="location-title"><h2>{location === 'The Alchemist' ? 'Magic Shop' : location === 'The Armory' ? 'Weapon Shop' : location}</h2></div>}
          {character && location === 'The Inn' && <BloodMeter value={character.blood_energy ?? 100} />}
          {location !== 'Inventory' && location !== 'The Inn' && location !== 'Wheel of Fate' && !['The Dawn Path', 'Blood Oaths', 'Talents'].includes(location) && <NpcDialogue location={location} />}
          {!signedIn && location === 'Cathedral' && <Button className="reference-login gothic-button" onClick={onSignIn}>Continue with Google</Button>}
        </>}
        <Button variant="ghost" className="reference-close" aria-label={creation ? 'Close character creation' : 'Return to Inn'} onClick={creation ? onCloseCreation : () => go('The Inn')} />
      </div>
      {children}
    </main>
  </div>;
}
