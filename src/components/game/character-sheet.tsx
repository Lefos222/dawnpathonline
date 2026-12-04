import { Backpack, Compass, Crosshair, Shield, Sparkles, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { equipmentSlots, xpRequired, type Character } from '@/lib/game-rules';
import { combatStatRows, combatStats, honorTier, honorTierProgress, nextHonorTier } from '@/lib/combat-stats';
import { AttributePanel } from './attribute-panel';
import { Currency } from './currency';

type Props = {
  character: Character;
  busy: boolean;
  title: string;
  act: (action: 'attribute' | 'point', payload: Record<string, string>) => void;
  onGo: (name: string) => void;
};

export function CharacterSheet({ character, busy, title, act, onGo }: Props) {
  const stats = combatStats(character);
  const tier = honorTier(character.honor);
  const nextTier = nextHonorTier(character.honor);
  const tierProgress = Math.round(honorTierProgress(character.honor) * 100);
  const required = xpRequired(character.level);
  const worn = equipmentSlots.filter((slot) => character.equipment[slot]).length;
  return <section className="character-sheet">
    <header className="character-hero">
      <div className="character-hero-portrait">
        <img src={characterPortrait(character.class, character.gender)} alt={`${character.gender} ${character.class}`} />
        <span className="character-level">LV. {character.level}</span>
      </div>
      <div className="character-hero-copy">
        <span className="character-overline">{character.race} · {character.class}</span>
        <h2>{character.name}</h2>
        {title && <span className="character-worn-title">“{title}”</span>}
        <div className="character-xp"><progress value={character.xp} max={required} /><small>{character.xp.toLocaleString()} / {required.toLocaleString()} XP</small></div>
        <div className="character-honor">
          <span className="honor-tier">Tier · {tier.name}</span>
          <div className="honor-meter"><span style={{ width: `${tierProgress}%` }} /></div>
          <small>{nextTier ? `${Math.max(0, nextTier.min - character.honor)} Honor to ${nextTier.name}` : 'Highest tier reached'}</small>
        </div>
      </div>
      <div className="character-wallet">
        <Currency amount={character.gold} />
        <Currency kind="petals" amount={character.bloodstones} />
        <span className="character-rating"><Crosshair />{stats.rating.toLocaleString()} rating</span>
      </div>
    </header>

    <div className="character-links">
      <Button variant="ghost" onClick={() => onGo('Inventory')}><Backpack />Equipment & Pack</Button>
      <Button variant="ghost" onClick={() => onGo('Skills')}><Sparkles />Bloodline Arts</Button>
      <Button variant="ghost" onClick={() => onGo('Blood Arena')}><Swords />Arena</Button>
      <Button variant="ghost" onClick={() => onGo('Travel')}><Compass />Travel</Button>
    </div>

    <div className="sheet-block">
      <div className="sheet-subhead"><Crosshair /><h3>Combat profile</h3><small>Duel rules · updates as you train</small></div>
      <div className="derived-grid">{combatStatRows(stats).map((row) => <div className="derived-stat" key={row.key} title={row.hint}>
        <span>{row.label}</span>
        <strong>{row.value}</strong>
        <small>{row.hint}</small>
      </div>)}</div>
    </div>

    <div className="sheet-block">
      <div className="sheet-subhead"><Shield /><h3>Attribute training</h3><small>{character.attribute_points} points · {character.gold.toLocaleString()} Gold</small></div>
      <AttributePanel character={character} busy={busy} act={act} showIdentity={false} />
    </div>

    <div className="sheet-block">
      <div className="sheet-subhead"><Shield /><h3>Worn equipment</h3><small>{worn} / {equipmentSlots.length} positions</small></div>
      <div className="equipment-mini-grid">{equipmentSlots.map((slot) => {
        const item = character.equipment[slot];
        return <Button variant="ghost" key={slot} className={`equipment-mini ${item ? `rarity-${item.rarity}` : 'empty'}`} title={item ? `${item.name} · +${item.bonus}` : `${slot} — empty`} aria-label={item ? `Inspect equipped ${item.name}` : `${slot} is empty`} onClick={() => onGo('Inventory')}>
          {item ? <img src={equipmentImage(item)} alt={item.name} /> : <span>{slot === 'Off-Hand / Relic' ? 'Relic' : slot}</span>}
        </Button>;
      })}</div>
    </div>
  </section>;
}
