import { useState } from 'react';
import { Backpack, Coins, Shield, X, Check, ArrowUp, ArrowDown, Sword, Shirt, Footprints, Hand, Crown, Gem, Circle, Scroll, FlaskConical, Droplets, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { potionArt } from '@/lib/adventure-assets';
import { inventoryArt } from '@/lib/inventory-assets';
import { AttributePanel } from './attribute-panel';
import { equipmentSlots, backpackCapacity, potionDefinitions, xpRequired, classPrimaryStat, statDefinitions, itemStats, itemStatLabel, itemPower, type Character, type GameItem } from '@/lib/game-rules';
import { gearQuality } from '@/lib/gear-quality';

export function EquipmentInventory({ character, busy, act }: { character: Character | null; busy: boolean; act: (action: 'equip' | 'sell' | 'potionuse' | 'attribute' | 'point', payload: Record<string, string | number | boolean>) => void }) {
  const [selected, setSelected] = useState<GameItem | null>(null); const [sale, setSale] = useState(false);
  const [view, setView] = useState('character');
  const [backpackPage, setBackpackPage] = useState(0);
  const equipment = character?.equipment ?? {}; const items = character?.inventory ?? [];
  const pages = Math.max(1, Math.ceil(items.length / backpackCapacity));
  const page = Math.min(backpackPage, pages - 1);
  const chosen = selected ? (items.find(i => i.id === selected.id) ?? Object.values(equipment).find(i => i.id === selected.id) ?? null) : null;
  const primaryKey = character ? classPrimaryStat[character.class] : undefined;
  const primaryName = statDefinitions.find(stat => stat.key === primaryKey)?.name ?? 'Strength';
  const equippedInSlot = chosen ? equipment[chosen.slot] : undefined;
  const compared = equippedInSlot && equippedInSlot.id !== chosen?.id ? equippedInSlot : null;
  const delta = compared && chosen ? itemPower(chosen) - itemPower(compared) : 0;
  const quality = chosen ? gearQuality(chosen) : null;
  return <section className={`equipment-screen reference-inventory inventory-vault inventory-view-${view}`}>
    <div className="equipment-identity"><div><h2>{character?.name ?? 'Your Inventory'}</h2><p>{character ? `${character.race} · ${character.class} · Level ${character.level}` : 'A bloodline awaits'}</p></div><div className="inventory-badges">{character && <span className="blood-dust-mark" title={`${primaryName} is the ${character.class} Blood Dust path`}><Droplets /><span>Blood Dust · {primaryName}</span></span>}<span><Shield />{Object.values(equipment).length} / 10 equipped</span></div></div>
    <div className="inventory-view-tabs collection-tabs"><Button variant="ghost" aria-pressed={view === 'character'} onClick={() => setView('character')}><Shield />Character</Button><Button variant="ghost" aria-pressed={view === 'backpack'} onClick={() => setView('backpack')}><Backpack />Backpack</Button></div>
    <div className="inventory-columns"><div className="inventory-character-column">
      <div className="inventory-doll"><div className="inventory-side-slots">{equipmentSlots.slice(0, 5).map(slot => renderSlot(slot))}</div><div className="inventory-portrait"><img src={characterPortrait(character?.class ?? 'Shadow Assassin', character?.gender ?? 'Female')} alt={`${character?.gender ?? 'Female'} ${character?.class ?? 'Shadow Assassin'}`} /><img className="inventory-portrait-frame" src={inventoryArt.portrait} alt="" /><strong>{character?.name ?? 'Your character'}</strong><span>{character?.class}</span></div><div className="inventory-side-slots">{equipmentSlots.slice(5).map(slot => renderSlot(slot))}</div><div className="inventory-level"><progress value={character?.xp ?? 0} max={xpRequired(character?.level ?? 1)} /><span>Level {character?.level ?? 1} · {character?.xp ?? 0} / {xpRequired(character?.level ?? 1)} XP</span></div></div>
      {character && <AttributePanel character={character} busy={busy} act={act} compact />}
    </div><div className="inventory-backpack-column">
      <div className="backpack-heading"><h3><Backpack />Backpack</h3><span>{items.length} / {backpackCapacity}</span></div>
      <div className="backpack-grid">{Array.from({ length: backpackCapacity }, (_, index) => {
        const item = items[page * backpackCapacity + index];
        const worn = item ? equipment[item.slot] : undefined;
        const upgrade = !!item && (!worn || itemPower(item) > itemPower(worn));
        const feedsDust = !!item && itemStats(item).some(stat => stat.stat === primaryKey);
        return <Button variant="ghost" key={item?.id ?? index} className={`backpack-cell ${item ? `rarity-${item.rarity}` : 'empty'} ${chosen?.id === item?.id && item ? 'selected' : ''}`} title={item ? `${item.rarity} ${item.name} · ${itemStatLabel(item)}${upgrade ? ' · Upgrade' : ''}` : `Empty backpack space ${index + 1}`} aria-label={item ? `Inspect ${item.name}` : `Empty backpack space ${index + 1}`} disabled={!item} onClick={() => { if (item) { setSelected(item); setSale(false); } }}>{item ? <img src={equipmentImage(item)} alt={item.name} /> : <span>{index + 1}</span>}{upgrade && <ArrowUp className="upgrade-mark" aria-hidden="true" />}{feedsDust && <Droplets className="dust-mark" aria-hidden="true" />}</Button>;
      })}</div>
      {pages > 1 && <div className="item-pagination"><Button variant="ghost" size="icon" aria-label="Previous stored items" disabled={page === 0} onClick={() => setBackpackPage(page - 1)}><ChevronLeft /></Button><span>Surplus gear · {page + 1} / {pages}</span><Button variant="ghost" size="icon" aria-label="Next stored items" disabled={page === pages - 1} onClick={() => setBackpackPage(page + 1)}><ChevronRight /></Button></div>}
      {character && potionDefinitions.some(p => (character.potion_inventory?.[p.stat] ?? 0) > 0) && <div className="inventory-potions">{potionDefinitions.filter(p => (character.potion_inventory?.[p.stat] ?? 0) > 0).map(p => <Button variant="outline" key={p.stat} title={`Drink ${p.name}`} aria-label={`Drink ${p.name}`} disabled={busy || !!character.activity || (character.potion_buffs?.[p.stat]?.remaining ?? 0) > 0} onClick={() => act('potionuse', { stat: p.stat })}><img src={potionArt[p.stat]} alt="" /><span>{character.potion_inventory[p.stat]}</span><FlaskConical /></Button>)}</div>}
    </div></div>
    {chosen && <div className="item-drawer" role="dialog" aria-label="Item details">
      <div className={`item-inspector rarity-${chosen.rarity}`}>
        <img src={equipmentImage(chosen)} alt={chosen.name} />
        <div className="item-inspector-body">
          <span className="item-rarity">{chosen.rarity} · {chosen.slot}</span>
          <h3>{chosen.name}</h3>
          <p>Level {chosen.level} · {itemStatLabel(chosen)}</p>
          {quality?.label && <p className="item-quality"><Sparkles />{quality.label} forging · +{quality.extra} extra {(chosen.stat ?? 'str').toUpperCase()}</p>}
          {itemStats(chosen).some(stat => stat.stat === primaryKey) && <span className="blood-dust-mark"><Droplets /><span>Feeds your Blood Dust</span></span>}
          {compared && <p className={`item-compare ${delta >= 0 ? 'is-upgrade' : 'is-downgrade'}`}>{delta >= 0 ? <ArrowUp /> : <ArrowDown />}{delta >= 0 ? 'Upgrade' : 'Downgrade'} · equipped {itemStatLabel(compared)}</p>}
          {chosen.equipped && <p className="item-compare is-equipped"><Check />Equipped</p>}
        </div>
        <div className="item-inspector-actions">
          <Button className="gothic-button" disabled={busy} onClick={() => act('equip', { id: chosen.id })}>{chosen.equipped ? <ArrowDown /> : <ArrowUp />}{chosen.equipped ? 'Unequip' : 'Equip'}</Button>
          {chosen.equipped
            ? <Button variant="outline" disabled title="Unequip this piece before selling it"><Coins />Unequip to sell</Button>
            : <Button variant="outline" disabled={busy} onClick={() => setSale(true)}><Coins />Sell · {chosen.sell}</Button>}
          <Button variant="ghost" size="icon" aria-label="Close item details" onClick={() => { setSelected(null); setSale(false); }}><X /></Button>
        </div>
      </div>
      {sale && !chosen.equipped && <div className="sale-confirm"><p>Sell {chosen.name} for {chosen.sell} Gold?</p><Button variant="outline" onClick={() => setSale(false)}>Keep</Button><Button className="gothic-button" disabled={busy} onClick={() => { act('sell', { id: chosen.id, confirmed: true }); setSale(false); setSelected(null); }}><Coins />Confirm sale</Button></div>}
    </div>}
  </section>;
  function renderSlot(slot: string) {
    const item = equipment[slot];
    const Icon = ({ 'Main Hand': Sword, Chest: Shirt, Boots: Footprints, Gloves: Hand, Head: Crown, Amulet: Gem, Ring: Circle, Talisman: Scroll, Cloak: Shirt, 'Off-Hand / Relic': Gem } as Record<string, typeof Shield>)[slot] ?? Shield;
    return <Button variant="ghost" key={slot} className={`loadout-slot ${item ? `rarity-${item.rarity}` : 'empty'}`} title={item ? `${item.name} · ${itemStatLabel(item)}` : slot} aria-label={item ? `Inspect equipped ${item.name}` : `Equip ${slot}`} onClick={() => { setSale(false); if (item) setSelected(item); else { const fits = items.find(i => i.slot === slot); if (fits) setSelected(fits); } }}><span className="slot-label">{slot === 'Off-Hand / Relic' ? 'Relic' : slot}</span>{item ? <img src={equipmentImage(item)} alt={item.name} /> : <Icon />}{item && <Check className="equipped-check" />}</Button>;
  }
}
