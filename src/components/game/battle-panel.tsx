import { useEffect, useRef, useState } from 'react';
import { SkipForward, Pause, Play, ChevronRight, Trophy, X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, monsters, equipmentImage } from '@/lib/game-assets';
import { projectileArt } from '@/lib/adventure-assets';
import { duelArt } from '@/lib/path-art';
import { xpRequired, type Character, type GameResponse } from '@/lib/game-rules';
import { Currency } from './currency';
import { playGameSound, playClassAttack } from '@/lib/game-audio';

type Result = NonNullable<GameResponse['result']>;
type Turn = NonNullable<Result['log']>[number];
/** One line of the battle chronicle, written from the game's own log. */
export const chronicleLine = (turn: Turn, hero: string, foe: string) => turn.actor === 'player'
  ? `${hero} — ${turn.ability} for ${turn.damage}`
  : turn.damage ? `${foe} strikes ${hero} for ${turn.damage}` : `${hero} slips aside from ${foe}`;

/** A number that runs towards its target instead of jumping, so health visibly drains as each blow lands. */
function useRunningNumber(target: number, milliseconds = 550) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    let frame = 0; const began = performance.now();
    const tick = (time: number) => {
      const t = Math.min(1, (time - began) / milliseconds);
      const value = Math.round(start + (target - start) * (1 - (1 - t) ** 3));
      from.current = value; setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, milliseconds]);
  return shown;
}

/** The duel as a painting: a battleground, two framed fighters and a chronicle. Playback only — the game already settled the result. */
export function BattlePanel({ result, character, onClose, onRepeat }: { result: Result; character: Character; onClose: () => void; onRepeat?: (() => void) | undefined }) {
  const log = result.log ?? [];
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const done = step >= log.length;
  const turn = log[Math.max(0, step - 1)];
  const playerTurn = turn?.actor === 'player';
  useEffect(() => { if (done || paused) return; const timer = setTimeout(() => setStep(s => s + 1), 1100 / speed); return () => clearTimeout(timer); }, [step, done, paused, speed]);
  // Sound follows the playback only; rewards were already settled by the server.
  useEffect(() => { if (done) playGameSound(result.victory === false ? 'defeat' : 'victory'); }, [done, result.victory]);
  const enemy = monsters[result.monster ?? 0];
  const foe = result.opponent;
  const foeName = foe?.name ?? enemy?.name ?? 'Opponent';
  const enemyClass = foe?.class ?? (['Bloodwarrior', 'Necromancer', 'Plague Bringer', 'Shadow Assassin'][Math.floor((result.monster ?? 0) % 4)] ?? 'Bloodwarrior');
  const soundedStep = useRef(0);
  useEffect(() => {
    if (step <= 0 || step > log.length || soundedStep.current === step) return;
    soundedStep.current = step;
    if (!turn) return;
    playClassAttack(turn.actor === 'player' ? character.class : enemyClass);
  }, [step, log.length, turn, character.class, enemyClass]);
  const maxHp = Math.max(1, result.maxHp ?? 100);
  const enemyMaxHp = Math.max(1, result.enemyMaxHp ?? 100);
  const ph = Math.max(0, Math.min(maxHp, turn?.playerHp ?? maxHp));
  const eh = Math.max(0, Math.min(enemyMaxHp, turn?.enemyHp ?? enemyMaxHp));
  const liveHp = { player: useRunningNumber(ph, 550 / speed), enemy: useRunningNumber(eh, 550 / speed) };
  const scene = foe ? 'arena' : result.stage !== undefined ? 'crypt' : 'wilds';
  const recent = log.slice(Math.max(0, step - 3), step);
  const fighter = (side: 'player' | 'enemy') => {
    const mine = side === 'player';
    const struck = !!turn && !done && (mine ? !playerTurn : playerTurn);
    const hp = liveHp[side]; const max = mine ? maxHp : enemyMaxHp;
    const fallen = done && (mine ? result.victory === false : result.victory !== false);
    return <article className={`duel4-fighter duel4-${side} ${struck ? 'is-struck' : ''} ${fallen ? 'is-fallen' : ''} ${hp / max < 0.25 ? 'is-bleeding' : ''}`} key={side}>
      <div className="duel4-arch" key={step}>
        <img className="duel4-face" src={mine ? characterPortrait(character.class, character.gender) : foe ? characterPortrait(foe.class, foe.gender) : enemy?.image} alt={mine ? 'Your character' : foeName} draggable={false} />
        <img className="duel4-frame" src={duelArt.arch} alt="" draggable={false} />
        {struck && <strong className="duel4-damage">{turn.damage ? `−${turn.damage}` : 'DODGE'}</strong>}
      </div>
      <div className="duel4-plate"><h3>{mine ? character.name : foeName}</h3><span>{mine ? `LV. ${character.level} · ${character.class}` : foe?.class ?? 'Creature of the Abyss'}</span></div>
      <div className="duel4-bar" role="progressbar" aria-label={mine ? 'Your health' : 'Enemy health'} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}><i style={{ width: `${hp / max * 100}%` }} /><img src={duelArt.bar} alt="" draggable={false} /><span>{hp.toLocaleString()} / {max.toLocaleString()}</span></div>
    </article>;
  };
  return <div className={`duel4 duel4-${scene}`} role="dialog" aria-label="Battle">
    <img className="duel4-ground" src={duelArt[scene]} alt="" draggable={false} />
    <div className="duel4-shade" aria-hidden="true" />
    <header className="duel4-head">
      <div><h2>{done ? result.title : 'Blood meets steel'}</h2><span>{done ? 'The night has passed judgment' : `Round ${turn?.round ?? 1}`}</span></div>
      <Button variant="ghost" size="icon" aria-label="Close battle" onClick={onClose}><X /></Button>
    </header>
    <div className="duel4-field">
      {fighter('player')}
      <div className="duel4-lane">
        <img className="duel4-emblem" src={duelArt.emblem} alt="" draggable={false} />
        {turn && !done && <img key={step} className={`duel4-shot ${playerTurn ? 'shot-right' : 'shot-left'}`} src={projectileArt[playerTurn ? character.class : enemyClass]} alt={`${playerTurn ? character.class : enemyClass} attack`} />}
        <span className="duel4-ability">{done ? (result.victory === false ? 'Defeat' : 'Victory') : turn?.ability ?? 'Prepare for battle'}</span>
      </div>
      {fighter('enemy')}
    </div>
    <ol className="duel4-chronicle" aria-label="Battle chronicle">{recent.length ? recent.map((line, i) => <li key={step - recent.length + i} className={line.actor === 'player' ? 'by-hero' : 'by-foe'}><b>Round {line.round}</b>{chronicleLine(line, character.name, foeName)}</li>) : <li>The fighters take their measure of each other…</li>}</ol>
    {done ? <footer className="duel4-foot duel4-spoils">
      <div className="duel4-xp" role="progressbar" aria-label="Experience" aria-valuemin={0} aria-valuemax={xpRequired(character.level)} aria-valuenow={character.xp}><i style={{ width: `${Math.min(100, character.xp / xpRequired(character.level) * 100)}%` }} /><span>Level {character.level} · {character.xp.toLocaleString()} / {xpRequired(character.level).toLocaleString()} XP</span></div>
      <div className="result-rewards"><Currency amount={result.gold ?? 0} /><span><Sparkles />{result.xp ?? 0} XP</span>{result.honor !== undefined && <span><Trophy />{result.honor} Honor</span>}</div>
      {result.loot && <div className="combat-loot"><img src={equipmentImage(result.loot)} alt={result.loot.name} /><span>{result.loot.rarity} · {result.loot.name}</span></div>}
      {onRepeat && result.victory !== false && <Button variant="outline" onClick={onRepeat}>Hunt again</Button>}
      <Button className="gothic-button" onClick={onClose}>Continue<ChevronRight /></Button>
    </footer> : <footer className="duel4-foot">
      <Button variant="outline" aria-label={paused ? 'Resume battle' : 'Pause battle'} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>
      <Button variant="outline" aria-label="Change battle speed" onClick={() => setSpeed(speed === 1 ? 2 : 1)}>{speed}×</Button>
      <Button variant="outline" onClick={() => setStep(log.length)}><SkipForward />Skip battle</Button>
      <span>{step} / {log.length} attacks</span>
    </footer>}
  </div>;
}
