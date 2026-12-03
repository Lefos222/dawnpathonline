import { useState } from 'react';
import { Plus, Sparkles, ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { classPrimaryStats, classPrimaryStat, statDefinitions, attributeCost, xpRequired, type Character } from '@/lib/game-rules';
import { characterPortrait } from '@/lib/game-assets';
import { attributeArt } from '@/lib/generated-ui-assets';
import { Currency } from './currency';
export function AttributePanel({ character, busy, act, compact = false }: { character: Character; busy: boolean; compact?: boolean; act: (action: 'attribute' | 'point', payload: Record<string, string>) => void }) {
  const [mode, setMode] = useState<'attribute' | 'point'>('attribute');
  const [page, setPage] = useState(0); const shown = compact ? statDefinitions.slice(page * 6, page * 6 + 6) : statDefinitions;
  const primary = classPrimaryStat[character.class];
  return <section className={`attribute-screen content-section ${compact ? 'inventory-attributes' : ''}`}>{!compact && <div className="attribute-identity"><img src={characterPortrait(character.class, character.gender)} alt={character.name} /><div><h2>{character.name}</h2><p>{character.class} · Level {character.level}</p><progress value={character.xp} max={xpRequired(character.level)} /><small>{character.xp} / {xpRequired(character.level)} XP</small></div></div>}
    <div className="attribute-tools"><div className="collection-tabs" role="tablist" aria-label="Training currency"><Button variant="ghost" role="tab" aria-selected={mode === 'attribute'} onClick={() => setMode('attribute')}><Currency amount={character.gold} /></Button><Button variant="ghost" role="tab" aria-selected={mode === 'point'} onClick={() => setMode('point')}><Sparkles />{character.attribute_points} points</Button></div></div>
    <div className="stat-grid">{shown.map((stat) => {
      const cost = attributeCost(character.bought[stat.key] ?? 0);
      const isPrimary = primary === stat.key;
      return <div className={`stat-training ${classPrimaryStats[character.class]?.includes(stat.key) ? 'class-affinity' : ''} ${isPrimary ? 'primary-stat' : ''}`} key={stat.key} title={isPrimary ? `${stat.name} is your class Blood Dust path` : undefined}>
        <img className="attribute-art" src={attributeArt[stat.key]} alt={stat.name} />
        <div>
          <span>{stat.name}{isPrimary && <em className="blood-dust-mark"><Droplets /><span>Blood Dust</span></em>}</span>
          <small>{isPrimary ? `Class path · ${stat.effect}` : stat.effect}</small>
        </div>
        <strong>{character.attributes[stat.key] ?? 10}{(character.potion_buffs?.[stat.key]?.remaining ?? 0) > 0 && <small className="active-potion-bonus">+{character.potion_buffs[stat.key]?.bonus}</small>}</strong>
        <Button variant="outline" className="attribute-buy" aria-label={`Train ${stat.name}`} title={mode === 'point' ? 'Use one attribute point' : `Train for ${cost} Gold`} disabled={busy || (mode === 'point' ? character.attribute_points < 1 : character.gold < cost)} onClick={() => act(mode, { attribute: stat.key })}><Plus /><span className="train-label">Train</span>{mode === 'point' ? <Sparkles /> : <Currency amount={cost} />}</Button>
      </div>;
    })}</div>
    {compact && <div className="item-pagination"><Button variant="ghost" size="icon" aria-label="Previous attributes" disabled={page === 0} onClick={() => setPage(0)}><ChevronLeft /></Button><span>{page + 1} / 2</span><Button variant="ghost" size="icon" aria-label="Next attributes" disabled={page === 1} onClick={() => setPage(1)}><ChevronRight /></Button></div>}
  </section>;
}
