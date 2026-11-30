import { useState } from 'react';
import { Flame, Lock, Sparkles, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { bestiary } from '@/lib/bestiary';
import { huntRules, type Character } from '@/lib/game-rules';
import { Currency } from './currency';
import { ListPagination } from './list-pagination';

const PER_PAGE = 3;

export function BestiaryPanel({ character, busy, act }: { character: Character | null; busy: boolean; act: (action: 'hunt', payload: Record<string, number>) => void }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(bestiary.length / PER_PAGE));
  const current = Math.min(page, pages - 1);
  const visible = bestiary.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE);
  const level = character?.level ?? 1;
  return <section className="bestiary-panel">
    <div className="section-header"><div><Swords/><h2>The Bestiary</h2></div><span className="section-count">{bestiary.length} creatures recorded</span></div>
    <div className="bestiary-grid">{visible.map((entry) => {
      const rules = huntRules(level, entry.index);
      const locked = level < rules.requiredLevel;
      return <article className="bestiary-card" key={entry.name}>
        <img src={entry.image} alt={entry.name}/>
        <div className="bestiary-body">
          <span className="eyebrow">{entry.region} · Level {rules.requiredLevel}</span>
          <h3>{entry.name}</h3>
          <p className="bestiary-lore">{entry.lore}</p>
          <div className="monster-rewards"><Currency amount={Math.floor(rules.gold * (character?.race === 'Human' ? 1.03 : 1))}/><span><Sparkles/>{rules.xp} XP</span><span><Flame/>{rules.energy} Blood</span></div>
          <Button className="gothic-button" disabled={busy || !!character?.activity || locked || (character?.blood_energy ?? 0) < rules.energy} onClick={() => act('hunt', { slot: entry.index })}>{locked ? <Lock/> : <Swords/>}{locked ? `Level ${rules.requiredLevel}` : 'Hunt'}</Button>
        </div>
      </article>;
    })}</div>
    <ListPagination page={current} pages={pages} onPage={setPage} label="creatures"/>
  </section>;
}
