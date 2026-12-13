import { useRef, useState, type DragEvent } from 'react';
import { Backpack, Coins, Shield, X, Check, ArrowUp, ArrowDown, Sword, Shirt, Footprints, Hand, Crown, Gem, Circle, Scroll, FlaskConical, Droplets, Sparkles, ChevronLeft, ChevronRight, User, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { potionArt } from '@/lib/adventure-assets';
import { vaultArt } from '@/lib/inventory-v3-assets';
import { AttributePanel } from './attribute-panel';
import { Currency } from './currency';
import { equipmentSlots, backpackCapacity, potionDefinitions, xpRequired, classPrimaryGroup, attributeGroups, attributeGroupOf, itemStats, itemStatLabel, itemPower, type Character, type GameItem } from '@/lib/game-rules';
import { gearQuality } from '@/lib/gear-quality';

const slotIcons: Record<string, typeof Shield> = { 'Main Hand': Sword, Chest: Shirt, Boots: Footprints, Gloves: Hand, Head: Crown, Amulet: Gem, Ring: Circle, Talisman: Scroll, Cloak: Shirt, 'Off-Hand / Relic': Gem };
const shortSlot = (slot: string) => slot === 'Off-Hand / Relic' ? 'Relic' : slot;
type Pane = 'hero' | 'worn' | 'bag';

/**
 * The armoury chest: the hero stands in the arch on the left, what they wear is listed
 * piece by piece in the middle, and the backpack with its item card sits on the right.
 * On a phone the three parts become tabs. Every change still goes through the game.
 *
 * Gear can be moved two ways and both end in the same `equip` action: on a mouse a piece
 * is dragged from the backpack onto its slot (or from a slot back onto the backpack),
 * and everywhere — phones included — a piece is picked with one tap and dropped onto a
 * glowing slot with the next. Pictures themselves are never draggable, so artwork can
 * not be pulled out of the page.
 */
export function EquipmentInventory({ character, busy, act }: { character: Character | null; busy: boolean; act: (action: 'equip' | 'sell' | 'potionuse' | 'attribute' | 'point', payload: Record<string, string | number | boolean>) => void }) {
  const [selected, setSelected] = useState<GameItem | null>(null);
  const [sale, setSale] = useState(false);
  const [pane, setPane] = useState<Pane>('hero');
  const [backpackPage, setBackpackPage] = useState(0);
  const [drag, setDrag] = useState<GameItem | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const dragRef = useRef<GameItem | null>(null);
  const equipment = character?.equipment ?? {};
  const items = character?.inventory ?? [];
  const pages = Math.max(1, Math.ceil(items.length / backpackCapacity));
  const page = Math.min(backpackPage, pages - 1);
  const chosen = selected ? (items.find(i => i.id === selected.id) ?? Object.values(equipment).find(i => i.id === selected.id) ?? null) : null;
  const primaryKey = character ? classPrimaryGroup[character.class] : undefined;
  const primaryName = attributeGroups.find(group => group.key === primaryKey)?.name ?? 'Strength';
  const equippedInSlot = chosen ? equipment[chosen.slot] : undefined;
  const compared = equippedInSlot && equippedInSlot.id !== chosen?.id ? equippedInSlot : null;
  const delta = compared && chosen ? itemPower(chosen) - itemPower(compared) : 0;
  const quality = chosen ? gearQuality(chosen) : null;
  const worn = Object.values(equipment);
  const gearPower = worn.reduce((total, item) => total + itemPower(item), 0);
  const level = character?.level ?? 1;
  const pick = (item: GameItem) => { setSelected(item); setSale(false); };
  const closeCard = () => { setSelected(null); setSale(false); };
  const potions = character ? potionDefinitions.filter(p => (character.potion_inventory?.[p.stat] ?? 0) > 0) : [];
  const fitsSlot = (item: GameItem, slot: string) => !item.equipped && item.slot === slot;
  const startDrag = (event: DragEvent<HTMLButtonElement>, item: GameItem) => {
    event.dataTransfer.setData('text/plain', item.id);
    event.dataTransfer.effectAllowed = 'move';
    setSale(false);
    dragRef.current = item;
    setDrag(item);
  };
  const endDrag = () => { dragRef.current = null; setDrag(null); setOver(null); };
  const draggedItem = (event: DragEvent) => {
    const id = event.dataTransfer.getData('text/plain');
    return dragRef.current ?? items.find(i => i.id === id) ?? Object.values(equipment).find(i => i.id === id) ?? null;
  };
  const place = (item: GameItem, slot: string) => {
    if (busy || !fitsSlot(item, slot)) return;
    act('equip', { id: item.id, target: slot });
    setSelected(null);
    setSale(false);
  };
  const stow = (item: GameItem) => {
    if (busy || !item.equipped) return;
    act('equip', { id: item.id });
    setSelected(null);
    setSale(false);
  };

  return <section className={`inventory-vault hero-vault vault-pane-${pane}`}>
    <div className="vault-tabs" role="tablist" aria-label="Inventory sections">
      <Button variant="ghost" role="tab" aria-selected={pane === 'hero'} onClick={() => setPane('hero')}><User />Hero</Button>
      <Button variant="ghost" role="tab" aria-selected={pane === 'worn'} onClick={() => setPane('worn')}><Shield />Worn</Button>
      <Button variant="ghost" role="tab" aria-selected={pane === 'bag'} onClick={() => setPane('bag')}><Backpack />Backpack</Button>
    </div>
    <div className="vault-body">
      <div className="vault-hero">
        <div className="vault-arch">
          <img className="vault-portrait" src={characterPortrait(character?.class ?? 'Shadow Assassin', character?.gender ?? 'Female')} alt={`${character?.gender ?? 'Female'} ${character?.class ?? 'Shadow Assassin'}`} draggable={false} />
          <img className="vault-arch-frame" src={vaultArt.arch} alt="" draggable={false} />
        </div>
        <h2>{character?.name ?? 'Your Inventory'}</h2>
        <p className="vault-kin">{character ? `${character.race} · ${character.class}` : 'A bloodline awaits'}</p>
        <div className="vault-level"><span>Level {level}</span><progress value={character?.xp ?? 0} max={xpRequired(level)} /><small>{character?.xp ?? 0} / {xpRequired(level)} XP</small></div>
        <dl className="vault-tally">
          <div><dt><Swords />Gear power</dt><dd>{gearPower}</dd></div>
          <div><dt><Shield />Worn</dt><dd>{worn.length} / 10</dd></div>
          <div><dt><Coins />Gold</dt><dd><Currency amount={character?.gold ?? 0} /></dd></div>
        </dl>
        {character && <span className="blood-dust-mark" title={`${primaryName} is the ${character.class} Blood Dust path`}><Droplets /><span>Blood Dust · {primaryName}</span></span>}
      </div>

      <div className="vault-worn">
        <h3><Shield />Worn equipment</h3>
        {chosen && !chosen.equipped && <p className="vault-place-hint">Tap the {shortSlot(chosen.slot)} slot to wear {chosen.name}, or drag it there.</p>}
        <div className="vault-slots">{equipmentSlots.map(slot => {
          const item = equipment[slot];
          const Icon = slotIcons[slot] ?? Shield;
          const target = !!chosen && fitsSlot(chosen, slot);
          return <Button variant="ghost" key={slot}
            className={`vault-slot ${item ? `rarity-${item.rarity}` : 'empty'} ${chosen && chosen.id === item?.id ? 'selected' : ''} ${target ? 'is-target' : ''} ${over === slot ? 'is-over' : ''} ${drag && item && drag.id === item.id ? 'is-dragging' : ''}`}
            title={item ? `${item.name} · ${itemStatLabel(item)}` : slot}
            aria-label={item ? `Inspect equipped ${item.name}` : `Equip ${slot}`}
            draggable={!!item}
            onDragStart={item ? event => startDrag(event, item) : undefined}
            onDragEnd={endDrag}
            onDragOver={event => { const held = dragRef.current; if (held && fitsSlot(held, slot)) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; if (over !== slot) setOver(slot); } }}
            onDragLeave={() => setOver(current => current === slot ? null : current)}
            onDrop={event => { event.preventDefault(); const moved = draggedItem(event); endDrag(); if (moved) place(moved, slot); }}
            onClick={() => {
              setSale(false);
              if (chosen && fitsSlot(chosen, slot)) { place(chosen, slot); return; }
              if (item) { setSelected(item); return; }
              const fits = items.find(i => i.slot === slot);
              if (fits) { setSelected(fits); setPane('bag'); }
            }}>
            <span className="vault-box">{item ? <img src={equipmentImage(item)} alt={item.name} draggable={false} /> : <Icon />}</span>
            <span className="vault-slot-text"><small>{shortSlot(slot)}</small><strong>{item ? item.name : 'Empty'}</strong>{item && <em>{itemStatLabel(item)}</em>}</span>
          </Button>;
        })}</div>
        {character && <AttributePanel character={character} busy={busy} act={act} compact />}
      </div>

      <div className="vault-bag">
        <h3><Backpack />Backpack<span>{items.length} / {backpackCapacity}</span></h3>
        <div className={`vault-grid ${over === 'bag' ? 'is-over' : ''}`}
          onDragOver={event => { if (dragRef.current?.equipped) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; if (over !== 'bag') setOver('bag'); } }}
          onDrop={event => { const moved = draggedItem(event); if (!moved?.equipped) return; event.preventDefault(); endDrag(); stow(moved); }}>
          {Array.from({ length: backpackCapacity }, (_, index) => {
            const item = items[page * backpackCapacity + index];
            const wornNow = item ? equipment[item.slot] : undefined;
            const upgrade = !!item && (!wornNow || itemPower(item) > itemPower(wornNow));
            const feedsDust = !!item && itemStats(item).some(stat => stat.stat === primaryKey);
            return <Button variant="ghost" key={item?.id ?? index}
              className={`vault-cell ${item ? `rarity-${item.rarity}` : 'empty'} ${chosen?.id === item?.id && item ? 'selected' : ''} ${drag && item && drag.id === item.id ? 'is-dragging' : ''}`}
              title={item ? `${item.rarity} ${item.name} · ${itemStatLabel(item)}${upgrade ? ' · Upgrade' : ''}` : `Empty backpack space ${index + 1}`}
              aria-label={item ? `Inspect ${item.name}` : `Empty backpack space ${index + 1}`}
              disabled={!item}
              draggable={!!item}
              onDragStart={item ? event => startDrag(event, item) : undefined}
              onDragEnd={endDrag}
              onClick={() => { if (item) pick(item); }}>
              {item && <img src={equipmentImage(item)} alt={item.name} draggable={false} />}
              {upgrade && <ArrowUp className="upgrade-mark" aria-hidden="true" />}
              {feedsDust && <Droplets className="dust-mark" aria-hidden="true" />}
            </Button>;
          })}</div>
        {drag && !drag.equipped && <div className={`vault-sell-zone ${over === 'sell' ? 'is-over' : ''}`}
          onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; if (over !== 'sell') setOver('sell'); }}
          onDragLeave={() => setOver(current => current === 'sell' ? null : current)}
          onDrop={event => { event.preventDefault(); const moved = draggedItem(event); endDrag(); if (moved) { setSelected(moved); setSale(true); } }}>
          <Coins /><span>Drop here to sell</span>
        </div>}
        {pages > 1 && <div className="item-pagination"><Button variant="ghost" size="icon" aria-label="Previous stored items" disabled={page === 0} onClick={() => setBackpackPage(page - 1)}><ChevronLeft /></Button><span>Surplus gear · {page + 1} / {pages}</span><Button variant="ghost" size="icon" aria-label="Next stored items" disabled={page === pages - 1} onClick={() => setBackpackPage(page + 1)}><ChevronRight /></Button></div>}
        {character && potions.length > 0 && <div className="vault-potions">{potions.map(p => <Button variant="outline" key={p.stat} title={`Drink ${p.name}`} aria-label={`Drink ${p.name}`} disabled={busy || !!character.activity || (character.potion_buffs?.[p.stat]?.remaining ?? 0) > 0} onClick={() => act('potionuse', { stat: p.stat })}><img src={potionArt[p.stat]} alt="" draggable={false} /><span>{character.potion_inventory[p.stat]}</span><FlaskConical /></Button>)}</div>}

        {!chosen && <p className="vault-hint">Choose a piece to see what it does, wear it or sell it.</p>}
      </div>
    </div>

    {/* The item card sits over the chest so its Equip and Sell buttons are always on screen, whatever the window size. */}
    {chosen && <div className="vault-card-overlay" onClick={closeCard}>
      <div className={`vault-card rarity-${chosen.rarity}`} role="dialog" aria-label="Item details" onClick={event => event.stopPropagation()}>
          <div className="vault-card-head">
            <span className="vault-box"><img src={equipmentImage(chosen)} alt={chosen.name} draggable={false} /></span>
            <div><span className="item-rarity">{chosen.rarity} · {chosen.slot}</span><h3>{chosen.name}</h3></div>
            <Button variant="ghost" size="icon" aria-label="Close item details" onClick={() => { setSelected(null); setSale(false); }}><X /></Button>
          </div>
          <p>Level {chosen.level} · {itemStatLabel(chosen)}</p>
          {quality?.label && <p className="item-quality"><Sparkles />{quality.label} forging · +{quality.extra} extra {attributeGroupOf(chosen.stat ?? 'str')?.name ?? 'Strength'}</p>}
          {itemStats(chosen).some(stat => stat.stat === primaryKey) && <span className="blood-dust-mark"><Droplets /><span>Feeds your Blood Dust</span></span>}
          {compared && <p className={`item-compare ${delta >= 0 ? 'is-upgrade' : 'is-downgrade'}`}>{delta >= 0 ? <ArrowUp /> : <ArrowDown />}{delta >= 0 ? 'Upgrade' : 'Downgrade'} · equipped {itemStatLabel(compared)}</p>}
          {chosen.equipped && <p className="item-compare is-equipped"><Check />Equipped</p>}
          {sale && !chosen.equipped
            ? <div className="sale-confirm"><p>Sell {chosen.name} for {chosen.sell} Gold?</p><Button variant="outline" onClick={() => setSale(false)}>Keep</Button><Button className="gothic-button" disabled={busy} onClick={() => { act('sell', { id: chosen.id, confirmed: true }); setSale(false); setSelected(null); }}><Coins />Confirm sale</Button></div>
            : <div className="vault-card-actions">
              <Button className="gothic-button" disabled={busy} onClick={() => act('equip', { id: chosen.id })}>{chosen.equipped ? <ArrowDown /> : <ArrowUp />}{chosen.equipped ? 'Unequip' : 'Equip'}</Button>
              {chosen.equipped
                ? <Button variant="outline" disabled title="Unequip this piece before selling it"><Coins />Unequip to sell</Button>
                : <Button variant="outline" disabled={busy} onClick={() => setSale(true)}><Coins />Sell · {chosen.sell}</Button>}
            </div>}
      </div>
    </div>}
  </section>;
}
