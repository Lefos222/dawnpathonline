import { useState, type ReactNode } from 'react';
import { Castle, ChevronRight, LoaderCircle, LogOut, Plus, Skull, Swords, Trash2, Wine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { art, characterPortrait } from '@/lib/game-assets';
import { gateArt } from '@/lib/gate-art';
import { duelArt } from '@/lib/path-art';
import { maxCharacters, xpRequired, type RosterEntry } from '@/lib/game-rules';
import { Currency } from './currency';

const lures = [
  { icon: Wine, title: 'The Inn', text: 'Take contracts from the Innkeeper' },
  { icon: Skull, title: 'The Catacombs', text: 'Fight down an endless road' },
  { icon: Castle, title: 'The Castle', text: 'Raise it stone by stone' },
  { icon: Swords, title: 'The Arena', text: 'Duel other players for honour' },
];

function GoogleMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }

function Embers() { return <div className="gate-embers" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 11) % 100}%`, animationDelay: `${-(i * 1.3) % 9}s`, animationDuration: `${7 + (i % 5) * 1.6}s` }} />)}</div>; }

function Gate({ scene, children }: { scene: 'gate' | 'crypt'; children: ReactNode }) {
  return <div className={`dawn-app gate gate-${scene}`}>
    {scene === 'gate'
      ? <><img className="gate-art gate-art-wide" src={gateArt.wide} alt="" draggable={false} /><img className="gate-art gate-art-tall" src={gateArt.tall} alt="" draggable={false} /></>
      : <img className="gate-art" src={gateArt.crypt} alt="" draggable={false} />}
    <div className="gate-shade" /><Embers />{children}
  </div>;
}

/** Sign-in screen: the cathedral gate with the oath panel. */
export function LoginGate({ ready, busy, error, onSignIn }: { ready: boolean; busy: boolean; error: string; onSignIn: () => void }) {
  return <Gate scene="gate"><main className="gate-oath">
    <img className="gate-logo" src={art.logo} alt="" draggable={false} />
    <h1>DAWN PATH</h1>
    <p className="gate-motto">The eternal night awaits.</p>
    <span className="gate-rule" aria-hidden="true"><i /></span>
    <ul className="gate-lures">{lures.map(({ icon: Icon, title, text }) => <li key={title}><Icon aria-hidden="true" /><div><strong>{title}</strong><span>{text}</span></div></li>)}</ul>
    {!ready ? <LoaderCircle className="animate-spin gate-spinner" aria-label="Opening the gates" /> : <>
      <Button className="google-button gate-google" disabled={busy} onClick={onSignIn}>{busy ? <LoaderCircle className="animate-spin" /> : <GoogleMark />}Continue with Google</Button>
      {error && <p role="alert" className="text-destructive gate-error">{error}</p>}
      <p className="gate-weekend">Every Saturday and Sunday: double Gold and Experience.</p>
      <small>Up to three characters for each account. Your progress is kept forever.</small>
    </>}
  </main></Gate>;
}

/** A waiting or failure notice on the gate painting. */
export function GateNotice({ title, children }: { title: string; children?: ReactNode }) {
  return <Gate scene="gate"><main className="gate-oath gate-notice"><img className="gate-logo" src={art.logo} alt="" draggable={false} /><h2>{title}</h2>{children}</main></Gate>;
}

/** Character choice: the account's heroes (three at most) stand on the crypt dais; one is picked, entered, or deleted by name. */
export function CharacterGate({ roster, picked, title, busy, error, onPick, onEnter, onNew, onDelete, onSwitch }: { roster: RosterEntry[]; picked: string; title?: string; busy: boolean; error: string; onPick: (id: string) => void; onEnter: (hero: RosterEntry) => void; onNew: () => void; onDelete: (hero: RosterEntry, typedName: string) => void; onSwitch: () => void }) {
  const [doomed, setDoomed] = useState('');
  const [typed, setTyped] = useState('');
  const character = roster.find(hero => hero.id === picked) ?? roster.find(hero => hero.active) ?? roster[0];
  if (!character) return null;
  const need = xpRequired(character.level);
  const share = Math.max(0, Math.min(100, character.xp / need * 100));
  const free = Math.max(0, maxCharacters - roster.length);
  return <Gate scene="crypt"><main className="gate-dais">
    <header><span>Your bloodline is known</span><h1>Choose your character</h1></header>
    <button type="button" className="gate-hero" disabled={busy} onClick={() => onEnter(character)} aria-label={`Enter the realm as ${character.name}`}>
      <span className="gate-hero-arch"><img className="gate-hero-face" src={characterPortrait(character.class, character.gender)} alt={`${character.gender} ${character.class}`} draggable={false} /><img className="gate-hero-frame" src={duelArt.arch} alt="" draggable={false} /></span>
    </button>
    <section className="gate-plate">
      <div className="gate-roster" role="group" aria-label={`Your characters, ${roster.length} of ${maxCharacters}`}>
        {roster.map(hero => <button type="button" key={hero.id} aria-pressed={hero.id === character.id} disabled={busy} onClick={() => { setDoomed(''); setTyped(''); onPick(hero.id); }}><img src={characterPortrait(hero.class, hero.gender)} alt="" draggable={false} /><strong>{hero.name}</strong><small>Level {hero.level}</small></button>)}
        {Array.from({ length: free }, (_, i) => <button type="button" key={`new-${i}`} className="gate-roster-new" disabled={busy} onClick={onNew} aria-label="Create a new character"><Plus aria-hidden="true" /><small>New character</small></button>)}
      </div>
      <h2>{character.name}</h2>
      {title && character.active && <em>{title}</em>}
      <p>Level {character.level} · {character.race} · {character.class}</p>
      <div className="gate-xp" role="progressbar" aria-label="Experience to next level" aria-valuemin={0} aria-valuemax={need} aria-valuenow={character.xp}><i style={{ width: `${share}%` }} /><span>{character.xp.toLocaleString()} / {need.toLocaleString()} XP</span></div>
      <div className="gate-purse"><Currency amount={character.gold} /><Currency kind="petals" amount={character.bloodstones} /></div>
      {error && <p role="alert" className="gate-error">{error}</p>}
      {doomed === character.id
        ? <form className="gate-delete" onSubmit={e => { e.preventDefault(); onDelete(character, typed); }}>
            <label htmlFor="gate-delete-name">Deleting {character.name} is forever. Type the name to confirm.</label>
            <input id="gate-delete-name" value={typed} onChange={e => setTyped(e.target.value)} maxLength={16} autoComplete="off" />
            <div><Button type="submit" variant="destructive" disabled={busy || typed !== character.name}><Trash2 />Delete forever</Button><Button type="button" variant="ghost" onClick={() => { setDoomed(''); setTyped(''); }}>Keep</Button></div>
          </form>
        : <>
            <Button className="gothic-button gate-enter" disabled={busy} onClick={() => onEnter(character)}>{busy ? <LoaderCircle className="animate-spin" /> : null}Enter the realm<ChevronRight /></Button>
            <div className="gate-actions"><Button variant="ghost" className="gate-switch" disabled={busy} onClick={() => { setTyped(''); setDoomed(character.id); }}><Trash2 />Delete character</Button><Button variant="ghost" className="gate-switch" onClick={onSwitch}><LogOut />Switch account</Button></div>
          </>}
    </section>
  </main></Gate>;
}
