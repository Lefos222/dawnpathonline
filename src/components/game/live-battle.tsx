import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Sparkles, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { projectileArt } from '@/lib/adventure-assets';
import { duelArt } from '@/lib/path-art';
import { gemArt } from '@/lib/arcane-assets';
import { castleArt } from '@/lib/castle-assets';
import { dawnIcons } from '@/lib/dawn-path-assets';
import { playClassAttack, playGameSound } from '@/lib/game-audio';
import { fightScene } from '@/lib/foe-look';
import { chapterOf, chapters, storyFoe, type FightState, type FightTurn } from '@/lib/rpg-rules';
import type { Character } from '@/lib/game-rules';
import { Currency } from './currency';

const beat = (count: number) => count > 8 ? 380 : 720;
const damageText = (turn: FightTurn) => turn.ability.startsWith('Dodged') ? 'DODGE' : turn.damage ? `−${turn.damage.toLocaleString()}` : turn.heal ? `+${turn.heal.toLocaleString()}` : '';

/** One line of the chronicle, from the game's own record of the blow. */
const tale = (turn: FightTurn, hero: string, foe: string) => {
  const me = turn.actor === 'player', who = me ? hero : foe, other = me ? foe : hero;
  if (turn.ability.startsWith('Dodged')) return `${other} slips aside from ${who}`;
  if (!turn.damage) return `${who} — ${turn.ability}, ${(turn.heal ?? 0).toLocaleString()} health back`;
  return `${who} — ${turn.ability} for ${turn.damage.toLocaleString()}`;
};

/** A battle that fights itself. The game has already decided every blow; this plays them back and then shows the spoils. */
export function LiveBattle({ fight, character, busy, error, onClose }: { fight: FightState; character: Character; busy: boolean; error: string; onClose: () => void }) {
  const log = fight.log;
  // One quiet beat before the first blow, while the fighters take each other's measure.
  const [step, setStep] = useState(-1);
  const playing = step < log.length;
  const live = playing && step >= 0 ? log[step] : undefined;
  useEffect(() => { if (step >= log.length) return; const timer = setTimeout(() => setStep(s => s + 1), step < 0 ? 900 : beat(log.length)); return () => clearTimeout(timer); }, [step, log.length]);
  const sounded = useRef(-1);
  useEffect(() => { if (!live || sounded.current === step) return; sounded.current = step; if (live.damage > 0) playClassAttack(live.actor === 'player' ? character.class : 'Bloodwarrior'); }, [live, step, character.class]);
  const ended = !playing;
  const rung = useRef(false);
  useEffect(() => { if (ended && !rung.current) { rung.current = true; playGameSound(fight.won ? fight.spoils?.loot ? 'loot' : 'victory' : 'defeat'); } }, [ended, fight.won, fight.spoils]);
  const scene = fightScene(fight);
  const hero = { hp: live?.playerHp ?? Math.floor(ended ? fight.h.hp : fight.h.max), max: Math.max(1, Math.floor(fight.h.max)) };
  const foe = { hp: live?.enemyHp ?? Math.floor(ended ? fight.f.hp : fight.f.max), max: Math.max(1, Math.floor(fight.f.max)) };
  const recent = log.slice(Math.max(0, step - 2), Math.max(0, step + 1));
  const side = (mine: boolean) => {
    const it = mine ? hero : foe, struck = !!live && live.damage > 0 && (mine ? live.actor !== 'player' : live.actor === 'player');
    const float = live && (live.damage > 0 || live.ability.startsWith('Dodged') ? (live.actor === 'player') !== mine : (live.actor === 'player') === mine);
    const fallen = ended && it.hp <= 0;
    return <article className={`duel4-fighter duel4-${mine ? 'player' : 'enemy'} ${struck ? 'is-struck' : ''} ${fallen ? 'is-fallen' : ''} ${it.hp / it.max < 0.25 ? 'is-bleeding' : ''}`}>
      <div className="duel4-arch" key={live ? step : 'rest'}>
        <img className="duel4-face" src={mine ? characterPortrait(character.class, character.gender) : scene.image} alt={mine ? 'Your hero' : scene.name} draggable={false} />
        <img className="duel4-frame" src={duelArt.arch} alt="" draggable={false} />
        {float && live && <strong className={`duel4-damage ${live.damage ? '' : 'is-heal'} ${live.ability.includes('Critical') ? 'is-critical' : ''}`}>{damageText(live)}</strong>}
      </div>
      <div className="duel4-plate"><h3>{mine ? character.name : scene.name}</h3><span>Level {mine ? character.level : fight.f.level}{!mine && fight.boss ? ' · Boss' : ''}</span></div>
      <div className="duel4-bar" role="progressbar" aria-label={mine ? 'Your health' : 'Enemy health'} aria-valuemin={0} aria-valuemax={it.max} aria-valuenow={it.hp}><i style={{ width: `${it.hp / it.max * 72}%`, transition: 'width .5s ease' }} /><img src={duelArt.bar} alt="" draggable={false} /><span>{it.hp.toLocaleString()} / {it.max.toLocaleString()}</span></div>
    </article>;
  };
  const spoils = fight.spoils;
  const story = fight.kind === 'story' ? { chapter: chapters[chapterOf(fight.step ?? 0)], boss: storyFoe(fight.step ?? 0).boss } : null;
  return <div className="duel4 live-battle" role="dialog" aria-label={`Battle against ${scene.name}`}>
    <img className="duel4-ground" src={scene.ground} alt="" draggable={false} /><div className="duel4-shade" aria-hidden="true" />
    <header className="duel4-head"><div><h2>{ended ? fight.kind === 'titan' ? 'The assault is over' : fight.won ? 'Victory' : 'Defeat' : scene.name}</h2><span>{live ? `${scene.place} · Round ${live.round}${fight.last ? ` of ${fight.last}` : ''}` : scene.place}</span></div></header>
    <div className="duel4-field">{side(true)}
      <div className="duel4-lane"><img className="duel4-emblem" src={duelArt.emblem} alt="" draggable={false} />
        {live && live.damage > 0 && <img key={step} className={`duel4-shot ${live.actor === 'player' ? 'shot-right' : 'shot-left'}`} src={projectileArt[live.actor === 'player' ? character.class : 'Bloodwarrior']} alt="" />}
        <span className="duel4-ability">{live?.ability ?? ''}</span></div>
      {side(false)}</div>
    {ended ? <footer className="live-spoils">
      {fight.kind === 'titan' && <p>You carved <b>{(spoils?.wounds ?? 0).toLocaleString()} wounds</b> into the Titan.</p>}
      {story && !fight.won && <p>{story.boss ? `“${story.chapter?.taunt}”` : 'The Path does not close. Train, better your gear, and return.'}</p>}
      {story?.boss && fight.won && <p className="live-ending">{story.chapter?.ending}</p>}
      {fight.won && spoils && <div className="result-rewards">
        {!!spoils.gold && <span>+<Currency amount={spoils.gold} /></span>}{!!spoils.xp && <span><Sparkles />+{spoils.xp.toLocaleString()} XP</span>}{!!spoils.petals && <span>+<Currency kind="petals" amount={spoils.petals} /></span>}{!!spoils.hearts && <span>+<Currency kind="hearts" amount={spoils.hearts} /></span>}
        {!!spoils.wood && <span><img src={castleArt.wood} alt="Wood" />+{spoils.wood}</span>}{!!spoils.stone && <span><img src={castleArt.stone} alt="Stone" />+{spoils.stone}</span>}{!!spoils.iron && <span><img src={dawnIcons.iron} alt="Blood Iron" />+{spoils.iron}</span>}{spoils.gem && <span><img src={gemArt[spoils.gem.kind]} alt="Gem" />Level {spoils.gem.level} gem</span>}
      </div>}
      {spoils?.loot && <div className="combat-loot"><img src={equipmentImage(spoils.loot)} alt="" /><span>{spoils.loot.rarity} · {spoils.loot.name}</span></div>}
      {!fight.won && fight.kind === 'foe' && <p>The hunt is spent, but the enemy still stands here if you want another try.</p>}
      {error && <p role="alert" className="live-error">{error}</p>}
      <Button className="gothic-button" disabled={busy} onClick={onClose}>Continue<ChevronRight /></Button>
    </footer> : <footer className="live-moves">
      <ol className="duel4-chronicle" aria-label="Battle chronicle">{recent.length ? recent.map((line, i) => <li key={step - recent.length + i} className={line.actor === 'player' ? 'by-hero' : 'by-foe'}><b>Round {line.round}</b>{tale(line, character.name, scene.name)}</li>) : <li>The fighters take their measure of each other…</li>}</ol>
      <Button variant="ghost" className="live-skip" onClick={() => setStep(log.length)}><SkipForward />Skip</Button>
    </footer>}
  </div>;
}
