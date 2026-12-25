import { useEffect, useRef, useState } from 'react';
import { Swords, Shield, Flame, Droplets, FastForward, DoorOpen, ChevronRight, TriangleAlert, Sparkles, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { projectileArt } from '@/lib/adventure-assets';
import { duelArt } from '@/lib/path-art';
import { gemArt } from '@/lib/arcane-assets';
import { castleArt } from '@/lib/castle-assets';
import { dawnIcons } from '@/lib/dawn-path-assets';
import { classKitOf } from '@/lib/balance-rules';
import { playClassAttack, playGameSound } from '@/lib/game-audio';
import { fightScene } from '@/lib/foe-look';
import { chapterOf, chapters, intentText, powerWait, storyFoe, type FightMove, type FightState, type FightTurn } from '@/lib/rpg-rules';
import type { Character } from '@/lib/game-rules';
import { Currency } from './currency';

const beat = (count: number) => count > 8 ? 380 : 720;
const damageText = (turn: FightTurn) => turn.ability.startsWith('Dodged') ? 'DODGE' : turn.damage ? `−${turn.damage.toLocaleString()}` : turn.heal ? `+${turn.heal.toLocaleString()}` : '';

/** A battle the player fights move by move. The game rolls every blow; this only shows the last exchange and sends the next move. */
export function LiveBattle({ fight, character, busy, error, onMove, onClose }: { fight: FightState; character: Character; busy: boolean; error: string; onMove: (move: FightMove, turn: number) => void; onClose: () => void }) {
  const key = `${fight.r}:${fight.done ? 1 : 0}`;
  const [seen, setSeen] = useState(key);
  const [step, setStep] = useState(fight.log.length);
  if (seen !== key) { setSeen(key); setStep(0); }
  const log = fight.log, playing = step < log.length;
  const turn = playing || (log.length > 0 && seen !== '0:0') ? log[Math.min(step, log.length - 1)] : undefined;
  const live = playing ? turn : undefined;
  useEffect(() => { if (step >= log.length) return; const timer = setTimeout(() => setStep(s => s + 1), beat(log.length)); return () => clearTimeout(timer); }, [step, log, key]);
  const kit = classKitOf(character.class);
  const sounded = useRef('');
  useEffect(() => {
    if (!live) return;
    const id = `${key}:${step}`; if (sounded.current === id) return; sounded.current = id;
    if (live.damage > 0) playClassAttack(live.actor === 'player' ? character.class : 'Bloodwarrior');
  }, [live, key, step, character.class]);
  const ended = !!fight.done && !playing;
  const rung = useRef(ended);
  useEffect(() => { if (ended && !rung.current) { rung.current = true; playGameSound(fight.won ? fight.spoils?.loot ? 'loot' : 'victory' : 'defeat'); } }, [ended, fight.won, fight.spoils]);
  const scene = fightScene(fight);
  const hero = { hp: live?.playerHp ?? Math.floor(fight.h.hp), max: Math.max(1, Math.floor(fight.h.max)) };
  const foe = { hp: live?.enemyHp ?? Math.floor(fight.f.hp), max: Math.max(1, Math.floor(fight.f.max)) };
  const wait = powerWait(fight.h), draughts = fight.h.draughts ?? 0, idle = busy || playing || !!fight.done;
  const intent = fight.intent ?? 'attack';
  const send = (move: FightMove) => { if (!idle) onMove(move, fight.r); };
  // Keys 1-4 answer the four moves on a computer.
  const sendRef = useRef(send); sendRef.current = send;
  useEffect(() => {
    const press = (event: KeyboardEvent) => { const move = ({ 1: 'strike', 2: 'power', 3: 'guard', 4: 'draught' } as Record<string, FightMove>)[event.key]; if (move && !(event.target instanceof HTMLInputElement)) sendRef.current(move); };
    window.addEventListener('keydown', press); return () => window.removeEventListener('keydown', press);
  }, []);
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
      <div className="duel4-plate"><h3>{mine ? character.name : scene.name}</h3><span>Level {mine ? character.level : fight.f.level}{!mine && fight.boss ? ' · Boss' : ''}{!playing && (mine ? fight.h.poison : fight.f.poison) ? ' · Poisoned' : ''}{!playing && !mine && fight.f.stagger ? ' · Staggered' : ''}</span></div>
      <div className="duel4-bar" role="progressbar" aria-label={mine ? 'Your health' : 'Enemy health'} aria-valuemin={0} aria-valuemax={it.max} aria-valuenow={it.hp}><i style={{ width: `${it.hp / it.max * 72}%`, transition: 'width .5s ease' }} /><img src={duelArt.bar} alt="" draggable={false} /><span>{it.hp.toLocaleString()} / {it.max.toLocaleString()}</span></div>
    </article>;
  };
  const spoils = fight.spoils;
  const story = fight.kind === 'story' ? { chapter: chapters[chapterOf(fight.step ?? 0)], boss: storyFoe(fight.step ?? 0).boss } : null;
  return <div className="duel4 live-battle" role="dialog" aria-label={`Battle against ${scene.name}`}>
    <img className="duel4-ground" src={scene.ground} alt="" draggable={false} /><div className="duel4-shade" aria-hidden="true" />
    <header className="duel4-head"><div><h2>{ended ? fight.kind === 'titan' ? 'The assault is over' : fight.won ? 'Victory' : fight.fled ? 'You slipped away' : 'Defeat' : scene.name}</h2><span>{ended ? scene.place : fight.r ? `${scene.place} · Round ${live?.round ?? fight.r}${fight.last ? ` of ${fight.last}` : ''}` : scene.place}</span></div></header>
    <div className="duel4-field">{side(true)}
      <div className="duel4-lane"><img className="duel4-emblem" src={duelArt.emblem} alt="" draggable={false} />
        {live && live.damage > 0 && <img key={step} className={`duel4-shot ${live.actor === 'player' ? 'shot-right' : 'shot-left'}`} src={projectileArt[live.actor === 'player' ? character.class : 'Bloodwarrior']} alt="" />}
        <span className="duel4-ability">{live?.ability ?? ''}</span></div>
      {side(false)}</div>
    {ended ? <footer className="live-spoils">
      {fight.kind === 'titan' && <p>You carved <b>{(spoils?.wounds ?? 0).toLocaleString()} wounds</b> into the Titan.</p>}
      {story && !fight.won && !fight.fled && <p>{story.boss ? `“${story.chapter?.taunt}”` : 'The Path does not close. Train, better your gear, and return.'}</p>}
      {story?.boss && fight.won && <p className="live-ending">{story.chapter?.ending}</p>}
      {fight.won && spoils && <div className="result-rewards">
        {!!spoils.gold && <span>+<Currency amount={spoils.gold} /></span>}{!!spoils.xp && <span><Sparkles />+{spoils.xp.toLocaleString()} XP</span>}{!!spoils.petals && <span>+<Currency kind="petals" amount={spoils.petals} /></span>}{!!spoils.hearts && <span>+<Currency kind="hearts" amount={spoils.hearts} /></span>}
        {!!spoils.wood && <span><img src={castleArt.wood} alt="Wood" />+{spoils.wood}</span>}{!!spoils.stone && <span><img src={castleArt.stone} alt="Stone" />+{spoils.stone}</span>}{!!spoils.iron && <span><img src={dawnIcons.iron} alt="Blood Iron" />+{spoils.iron}</span>}{spoils.gem && <span><img src={gemArt[spoils.gem.kind]} alt="Gem" />Level {spoils.gem.level} gem</span>}
      </div>}
      {spoils?.loot && <div className="combat-loot"><img src={equipmentImage(spoils.loot)} alt="" /><span>{spoils.loot.rarity} · {spoils.loot.name}</span></div>}
      {!fight.won && fight.kind === 'foe' && <p>The hunt is spent, but the enemy still stands here if you want another try.</p>}
      <Button className="gothic-button" disabled={busy} onClick={onClose}>Continue<ChevronRight /></Button>
    </footer> : <footer className="live-moves">
      <p className={`live-intent is-${intent}`} role="status">{playing ? ' ' : <>{intent === 'heavy' ? <TriangleAlert /> : intent === 'guard' ? <Shield /> : <Swords />}{intentText[intent]}</>}</p>
      {error && <p role="alert" className="live-error">{error}</p>}
      <div className="live-actions">
        <Button variant="ghost" disabled={idle} onClick={() => send('strike')}><Swords /><b>Strike</b><small>A steady blow</small></Button>
        <Button variant="ghost" className="is-power" disabled={idle || wait > 0} onClick={() => send('power')}><Flame /><b>{kit?.ability ?? 'Power'}</b><small>{wait ? `Ready in ${wait}` : 'Ready'}</small></Button>
        <Button variant="ghost" className={intent === 'heavy' && !playing ? 'is-called' : ''} disabled={idle} onClick={() => send('guard')}><Shield /><b>Guard</b><small>Block 65%, then punish</small></Button>
        <Button variant="ghost" disabled={idle || draughts < 1} onClick={() => send('draught')}><Droplets /><b>Blood Draught</b><small>{draughts ? 'Heal 30%, once' : 'Spent'}</small></Button>
      </div>
      <div className="live-side">{playing ? <Button variant="ghost" onClick={() => setStep(log.length)}><SkipForward />Skip</Button> : <><Button variant="ghost" disabled={idle} onClick={() => send('auto')}><FastForward />Fight on by instinct</Button><Button variant="ghost" disabled={idle} onClick={() => send('flee')}><DoorOpen />Flee</Button></>}</div>
    </footer>}
  </div>;
}
