import { useEffect, useRef, useState } from 'react';
import { Backpack, Hourglass, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { duelArt, journeyFor } from '@/lib/path-art';
import { instantCost, type Character } from '@/lib/game-rules';
import { Currency } from './currency';

export const journeyClock = (seconds: number) => { const s = Math.max(0, Math.ceil(seconds)); const h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/** How much of the road is behind the hero, 0 to 1. */
export const journeyProgress = (remaining: number, total: number) => total <= 0 ? 1 : Math.max(0, Math.min(1, 1 - remaining / total));

/** The travel screen shown while a quest is underway: one of four paintings and the time left. The game keeps the timer, and the battle starts by itself on arrival. */
export function QuestJourney({ character, remaining, paused, busy, hearts: heartsReady = false, onSkip, onBattle }: { character: Character; remaining: number; paused: boolean; busy: boolean; hearts?: boolean; onSkip: () => void; onBattle: () => void }) {
  const activity = character.activity;
  // Older quests carry no start time, so the longest wait seen stands in for the whole road.
  const longest = useRef({ ends: '', total: 0 });
  // The battle begins by itself a moment after arrival. It is tried once per quest; if the game refuses, the button below tries again.
  const [met, setMet] = useState('');
  const battle = useRef(onBattle);
  useEffect(() => { battle.current = onBattle; });
  const ends = activity?.ends ?? '', ready = !!ends && remaining <= 0 && !paused && !busy && met !== ends;
  useEffect(() => { if (!ready) return; const timer = setTimeout(() => { setMet(ends); battle.current(); }, 1200); return () => clearTimeout(timer); }, [ready, ends]);
  if (!activity) return null;
  if (longest.current.ends !== activity.ends) longest.current = { ends: activity.ends, total: 0 };
  longest.current.total = Math.max(longest.current.total, remaining);
  const total = activity.started ? (Date.parse(activity.ends) - Date.parse(activity.started)) / 1000 : longest.current.total;
  const done = remaining <= 0;
  const skip = instantCost(remaining);
  return <section className="quest-journey" role="dialog" aria-label="Quest underway">
    <img className="journey-art" src={journeyFor(activity.name)} alt="" draggable={false} />
    <div className="journey-card">
      <span className="eyebrow">{done ? 'You have arrived' : activity.stage !== undefined ? 'Descending into the Catacombs' : 'On a quest'}</span>
      <h2>{activity.name}</h2>
      <strong className="journey-clock" role="timer" aria-label="Time remaining">{done ? '00:00' : journeyClock(remaining)}</strong>
      <span className="journey-sub">{done ? 'Your enemy stands before you.' : 'remaining until the quest is done'}</span>
      <div className="journey-bar" role="progressbar" aria-label="Quest progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(journeyProgress(remaining, total) * 100)}><i style={{ width: `${journeyProgress(remaining, total) * 100}%` }} /><img src={duelArt.bar} alt="" draggable={false} /></div>
      {done ? paused
        ? <p className="journey-paused" role="status"><Backpack />Backpack full — sell or equip an item and the quest resumes by itself.</p>
        : met === ends && !busy ? <Button className="gothic-button" onClick={onBattle}><Swords />Try the battle again</Button>
        : <p className="journey-paused" role="status"><Swords />The battle begins…</p>
        : <Button className="gothic-button" disabled={busy || (heartsReady && (character.hearts ?? 0) < skip)} onClick={onSkip}><Hourglass />Finish now <Currency kind={heartsReady ? 'hearts' : 'petals'} amount={skip} /></Button>}
    </div>
  </section>;
}
