import { useState } from 'react';
import { Award, Backpack, Check, Coins, Crown, Flame, FlaskConical, Gem, Lock, Rabbit, ScrollText, Shield, Skull, Swords, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deedProgress, deeds, isDeedUnlocked, unlockedDeeds, type Deed, type DeedIcon } from '@/lib/achievements';
import type { Character } from '@/lib/game-rules';
import { ListPagination } from './list-pagination';

const deedIcons: Record<DeedIcon, typeof Award> = {
  swords: Swords,
  skull: Skull,
  trophy: Trophy,
  backpack: Backpack,
  shield: Shield,
  coins: Coins,
  gem: Gem,
  flame: Flame,
  rabbit: Rabbit,
  flask: FlaskConical,
  scroll: ScrollText,
  crown: Crown,
};

const PER_PAGE = 6;

export function DeedsPanel({ character, wornTitle, onWearTitle }: { character: Character | null; wornTitle: string; onWearTitle: (title: string) => void }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(deeds.length / PER_PAGE));
  const current = Math.min(page, pages - 1);
  const visible = deeds.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE);
  const unlocked = unlockedDeeds(character).length;
  return <section className="deeds-panel">
    <div className="deeds-summary"><Award/><div><strong>{unlocked} / {deeds.length} deeds</strong><span>{wornTitle ? `Wearing “${wornTitle}”` : 'No title worn yet'}</span></div>{wornTitle && <Button variant="outline" onClick={() => onWearTitle('')}>Remove title</Button>}</div>
    <div className="deed-grid">{visible.map((deed) => <DeedCard key={deed.id} deed={deed} character={character} wornTitle={wornTitle} onWearTitle={onWearTitle}/>)}</div>
    <ListPagination page={current} pages={pages} onPage={setPage} label="deeds"/>
  </section>;
}

function DeedCard({ deed, character, wornTitle, onWearTitle }: { deed: Deed; character: Character | null; wornTitle: string; onWearTitle: (title: string) => void }) {
  const Icon = deedIcons[deed.icon];
  const progress = deedProgress(deed, character);
  const unlocked = isDeedUnlocked(deed, character);
  const wearing = unlocked && wornTitle === deed.title;
  return <article className={`deed-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
    <div className="deed-mark">{unlocked ? <Icon/> : <Lock/>}</div>
    <h3>{deed.name}</h3>
    <p>{deed.description}</p>
    <progress aria-label={`${deed.name} progress`} value={progress} max={deed.target}/>
    <small>{Math.min(progress, deed.target).toLocaleString()} / {deed.target.toLocaleString()} {deed.unit}</small>
    <em>“{deed.title}”</em>
    {unlocked
      ? <Button variant={wearing ? 'outline' : 'ghost'} className={wearing ? '' : 'gothic-button'} disabled={wearing} onClick={() => onWearTitle(deed.title)}>{wearing ? <><Check/>Wearing title</> : 'Wear title'}</Button>
      : <Button variant="outline" disabled><Lock/>Locked</Button>}
  </article>;
}
