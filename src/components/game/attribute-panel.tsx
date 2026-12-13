import { useState } from 'react';
import { Plus, Sparkles, Droplets } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { attributeGroups, classPrimaryGroup, groupCost, groupValue, xpRequired, type Character } from '@/lib/game-rules';
import { classMainAttributeOf, classCounterOf, counterCap } from '@/lib/balance-rules';
import { characterPortrait } from '@/lib/game-assets';
import { attributeArt } from '@/lib/generated-ui-assets';
import { Currency } from './currency';
/** Five attributes, trained with Gold or with level-up points; the game applies every upgrade. */
export function AttributePanel({ character, busy, act, compact = false }: { character: Character; busy: boolean; compact?: boolean; act: (action: 'attribute' | 'point', payload: Record<string, string>) => void }) {
  const [mode, setMode] = useState<'attribute' | 'point'>('attribute');
  const primary = classPrimaryGroup[character.class];
  const mainAttribute = classMainAttributeOf(character.class);
  const counter = classCounterOf(character.class);
  const counterShare = Math.round(Math.min(counterCap, counter?.reduction ?? 0) * 100);
  return <section className={`attribute-screen content-section five-attributes ${compact ? 'inventory-attributes' : ''}`}>{!compact && <div className="attribute-identity"><img src={characterPortrait(character.class, character.gender)} alt={character.name} /><div><h2>{character.name}</h2><p>{character.class} · Level {character.level}</p><p className="attribute-path"><b>{mainAttribute?.name ?? '—'} path</b>{counter && <> · counters {counter.counters} (−{counterShare}% damage)</>}</p><progress value={character.xp} max={xpRequired(character.level)} /><small>{character.xp} / {xpRequired(character.level)} XP</small></div></div>}
    <div className="attribute-tools"><div className="collection-tabs" role="tablist" aria-label="Training currency"><Button variant="ghost" role="tab" aria-selected={mode === 'attribute'} onClick={() => setMode('attribute')}><Currency amount={character.gold} /></Button><Button variant="ghost" role="tab" aria-selected={mode === 'point'} onClick={() => setMode('point')}><Sparkles />{character.attribute_points} points</Button></div></div>
    <div className="stat-grid">{attributeGroups.map((group) => {
      const cost = groupCost(character.bought, group);
      const isPrimary = primary === group.key;
      const potion = group.stats.reduce((sum, stat) => sum + ((character.potion_buffs?.[stat]?.remaining ?? 0) > 0 ? character.potion_buffs[stat]?.bonus ?? 0 : 0), 0);
      return <div className={`stat-training ${isPrimary ? 'class-affinity primary-stat' : ''}`} key={group.key} title={isPrimary ? `${group.name} is your class Blood Dust path` : undefined}>
        <img className="attribute-art" src={attributeArt[group.art]} alt={group.name} />
        <div>
          <span>{group.name}{isPrimary && <em className="blood-dust-mark"><Droplets /><span>Blood Dust</span></em>}</span>
          <small>{group.effect}</small>
        </div>
        <strong>{groupValue(character.attributes, group)}{potion > 0 && <small className="active-potion-bonus">+{potion}</small>}</strong>
        <Button variant="outline" className="attribute-buy" aria-label={`Train ${group.name}`} title={mode === 'point' ? 'Use one attribute point' : `Train for ${cost} Gold`} disabled={busy || (mode === 'point' ? character.attribute_points < 1 : character.gold < cost)} onClick={() => act(mode, { attribute: group.key })}><Plus /><span className="train-label">Train</span>{mode === 'point' ? <Sparkles /> : <Currency amount={cost} />}</Button>
      </div>;
    })}</div>
  </section>;
}
