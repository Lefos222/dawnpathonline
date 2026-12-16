import { useState } from 'react';
import { ChevronLeft, ChevronRight, Dices, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { races, classes, characterPortrait } from '@/lib/game-assets';
import { classKitOf } from '@/lib/balance-rules';
import { classEmblems } from '@/lib/opening-art';
import { duelArt } from '@/lib/path-art';
import { cleanName, validName } from '@/lib/game-rules';

const givenNames = ['Nyx Ashborn', 'Vesper Morrigan', 'Morrigan Vale', 'Lucien Dusk', 'Sorin Blackthorn', 'Ilse Ravenmoor', 'Corvin Nightfall', 'Selene Thorne', 'Draven Holloway', 'Mara Vex'];
const genders = ['Female', 'Male'];

/**
 * Character creation: bloodline on the left, the hero in the arch in the middle and
 * the class with its whole kit on the right. Only the four bloodlines, five classes,
 * two predefined portraits and a name are chosen — never appearance.
 */
export function CharacterCreation({ busy, error, onCreate, onBack }: { busy: boolean; error: string; onCreate: (payload: Record<string, string>) => void; onBack?: (() => void) | undefined }) {
  const [race, setRace] = useState('Human');
  const [chosenClass, setClass] = useState('Bloodwarrior');
  const [gender, setGender] = useState('Female');
  const [name, setName] = useState('');
  const bloodline = races.find(entry => entry.name === race);
  const path = classes.find(entry => entry.name === chosenClass);
  const kit = classKitOf(chosenClass);
  const named = cleanName(name);
  const ready = validName(named);
  return <form className="forge" onSubmit={e => { e.preventDefault(); if (ready) onCreate({ name: named, race, class: chosenClass, gender }); }}>
    <header className="forge-head"><span>A new blood enters the night</span><h2>Forge your hero</h2></header>

    <section className="forge-col" aria-label="Bloodline">
      <h3><i>I</i>Bloodline</h3>
      <div className="forge-cards">{races.map(entry => <button type="button" key={entry.name} className="forge-card" aria-pressed={race === entry.name} onClick={() => setRace(entry.name)}><img src={entry.image} alt="" draggable={false} /><span>{entry.name}</span></button>)}</div>
      {bloodline && <div className="forge-detail" key={bloodline.name}>
        <strong>{bloodline.name}</strong>
        <em>{bloodline.description}</em>
        <p className="forge-plus"><b>Strength</b>{bloodline.passive}</p>
        <p className="forge-minus"><b>Weakness</b>{bloodline.weakness}</p>
      </div>}
    </section>

    <section className="forge-hero" aria-label="Your character">
      <div className="forge-arch" key={`${chosenClass}-${gender}`}><img className="forge-face" src={characterPortrait(chosenClass, gender)} alt={`${gender} ${race} ${chosenClass}`} draggable={false} /><img className="forge-frame" src={duelArt.arch} alt="" draggable={false} /></div>
      <p className="forge-summary">{gender} · {race} · {chosenClass}</p>
      <div className="forge-gender" role="group" aria-label="Gender">{genders.map(entry => <button type="button" key={entry} aria-label={entry} aria-pressed={gender === entry} onClick={() => setGender(entry)}><img src={characterPortrait(chosenClass, entry)} alt="" draggable={false} />{entry}</button>)}</div>
      <label htmlFor="character-name">YOUR NAME</label>
      <div className="forge-name">
        <input id="character-name" aria-label="YOUR NAME" value={name} onChange={e => setName(e.target.value)} minLength={3} maxLength={16} pattern="[A-Za-z0-9]+( [A-Za-z0-9]+)*" title="Letters, numbers and single spaces" placeholder="3 to 16 letters" required autoComplete="off" />
        <button type="button" aria-label="Generate character name" onClick={() => setName(givenNames[Math.floor(Math.random() * givenNames.length)] ?? 'Nyx Ashborn')}><Dices aria-hidden="true" /></button>
      </div>
    </section>

    <section className="forge-col" aria-label="Class">
      <h3><i>II</i>Class</h3>
      <div className="forge-cards forge-cards-five">{classes.map(entry => <button type="button" key={entry.name} className="forge-card" aria-pressed={chosenClass === entry.name} onClick={() => setClass(entry.name)}><img src={characterPortrait(entry.name, gender)} alt="" draggable={false} />{classEmblems[entry.name] && <img className="forge-emblem" src={classEmblems[entry.name]} alt="" draggable={false} />}<span>{entry.name}</span></button>)}</div>
      {path && kit && <div className="forge-detail" key={path.name}>
        <strong>{path.name}<small>{kit.role}</small></strong>
        <em>{path.description}</em>
        <p><b>Main attribute</b>{path.attribute}</p>
        <p className="forge-power"><b>{kit.ability}</b>{kit.abilityText}</p>
        <p className="forge-power"><b>{kit.talent}</b>{kit.talentText}</p>
        <p className="forge-plus"><b>Passive</b>{kit.passive}</p>
        {path.counter && <p className="forge-plus"><b>Counters</b>{path.counter} — takes {path.counterPercent}% less from them</p>}
      </div>}
    </section>

    <footer className="forge-foot">
      {onBack ? <Button variant="ghost" type="button" className="forge-back" onClick={onBack}><ChevronLeft />My characters</Button> : <span />}
      {error ? <p className="forge-error" role="alert">{error}</p> : <p className="forge-note">Your bloodline, class and name are forever.</p>}
      <Button type="submit" className="gothic-button forge-save" aria-label="Save & enter" disabled={busy || !ready}>{busy ? <LoaderCircle className="animate-spin" /> : null}Begin the journey<ChevronRight /></Button>
    </footer>
  </form>;
}
