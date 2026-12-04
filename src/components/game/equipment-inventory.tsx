import { useState, type DragEvent } from 'react';
import { ArrowDown, ArrowUp, Backpack, Check, ChevronLeft, ChevronRight, Circle, Coins, Crown, Droplets, FlaskConical, Footprints, Gem, Hand, Scroll, Shield, Shirt, Sparkles, Sword, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { potionArt } from '@/lib/adventure-assets';
import { inventoryArt } from '@/lib/inventory-assets';
import { AttributePanel } from './attribute-panel';
import { equipmentSlots, backpackCapacity, potionDefinitions, xpRequired, classPrimaryStat, statDefinitions, type Character, type GameItem } from '@/lib/game-rules';
import { gearQuality } from '@/lib/gear-quality';

type SortMode = 'stored' | 'rarity' | 'bonus' | 'name';
type RarityFilter = 'all' | 'Common' | 'Uncommon' | 'Rare' | 'Epic';
type CategoryFilter = 'all' | 'weapon' | 'armor' | 'accessory';

const rarityRank: Record<string, number> = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3 };

function categoryOf(slot: string): Exclude<CategoryFilter, 'all'> {
  if (slot === 'Main Hand' || slot === 'Off-Hand / Relic') return 'weapon';
  if (slot === 'Head' || slot === 'Chest' || slot === 'Gloves' || slot === 'Boots' || slot === 'Cloak') return 'armor';
  return 'accessory';
}

export function EquipmentInventory({ character, busy, act }: { character: Character | null; busy: boolean; act: (action: 'equip' | 'sell' | 'potionuse' | 'attribute' | 'point', payload: Record<string, string | number | boolean>) => void }) {
  const [selected, setSelected] = useState<GameItem | null>(null); const [sale, setSale] = useState(false);
  const [view, setView] = useState('character');
  const [sort, setSort] = useState<SortMode>('stored');
  const [rarity, setRarity] = useState<RarityFilter>('all');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [dragging, setDragging] = useState<GameItem | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [pendingEquip, setPendingEquip] = useState<GameItem | null>(null);
  const [backpackPage, setBackpackPage] = useState(0);
  const equipment = character?.equipment ?? {}; const items = character?.inventory ?? [];
  const chosen = selected ? (items.find(i => i.id === selected.id) ?? Object.values(equipment).find(i => i.id === selected.id) ?? null) : null;
  const primaryKey = character ? classPrimaryStat[character.class] : undefined;
  const primaryName = statDefinitions.find(stat => stat.key === primaryKey)?.name ?? 'Strength';
  const equippedInSlot = chosen ? equipment[chosen.slot] : undefined;
  const compared = equippedInSlot && equippedInSlot.id !== chosen?.id ? equippedInSlot : null;
  const delta = compared && chosen ? chosen.bonus - compared.bonus : 0;
  const quality = chosen ? gearQuality(chosen) : null;
  const selectedIsInPack = !!selected && items.some((item) => item.id === selected.id);

  const visibleItems = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => rarity === 'all' || item.rarity === rarity)
    .filter(({ item }) => category === 'all' || categoryOf(item.slot) === category)
    .sort((a, b) => {
      if (sort === 'rarity') return (rarityRank[b.item.rarity] ?? 0) - (rarityRank[a.item.rarity] ?? 0);
      if (sort === 'bonus') return b.item.bonus - a.item.bonus;
      if (sort === 'name') return a.item.name.localeCompare(b.item.name);
      return a.index - b.index;
    })
    .map(({ item }) => item);
  const pages = Math.max(1, Math.ceil(visibleItems.length / backpackCapacity));
  const page = Math.min(backpackPage, pages - 1);

  function chooseItem(item: GameItem) {
    setSelected(item);
    setSale(false);
    setPendingEquip(null);
    setNotice('');
  }

  function requestEquip(item: GameItem) {
    const worn = equipment[item.slot];
    if (worn && worn.id !== item.id && item.bonus < worn.bonus) {
      setPendingEquip(item);
      setSale(false);
      return;
    }
    setPendingEquip(null);
    setNotice('');
    act('equip', { id: item.id });
  }

  function dropOnSlot(event: DragEvent<HTMLButtonElement>, slot: string) {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain') || dragging?.id || '';
    const item = items.find((entry) => entry.id === id) ?? null;
    setDropTarget(null);
    setDragging(null);
    if (!item) return;
    if (item.slot !== slot) {
      setNotice(`${item.name} cannot be worn in the ${slot} position.`);
      return;
    }
    requestEquip(item);
  }

  return <section className={`equipment-screen reference-inventory inventory-vault inventory-view-${view}`}>
    <div className="equipment-identity"><div><h2>{character?.name ?? 'Your Inventory'}</h2><p>{character ? `${character.race} · ${character.class} · Level ${character.level}` : 'A bloodline awaits'}</p></div><div className="inventory-badges">{character && <span className="blood-dust-mark" title={`${primaryName} is the ${character.class} Blood Dust path`}><Droplets /><span>Blood Dust · {primaryName}</span></span>}<span><Shield />{Object.values(equipment).length} / 10 equipped</span></div></div>
    <div className="inventory-view-tabs collection-tabs"><Button variant="ghost" aria-pressed={view === 'character'} onClick={() => setView('character')}><Shield />Character</Button><Button variant="ghost" aria-pressed={view === 'backpack'} onClick={() => setView('backpack')}><Backpack />Backpack</Button></div>
    <div className="inventory-columns"><div className="inventory-character-column">
      <div className="inventory-doll"><div className="inventory-side-slots">{equipmentSlots.slice(0, 5).map(slot => renderSlot(slot))}</div><div className="inventory-portrait"><img src={characterPortrait(character?.class ?? 'Shadow Assassin', character?.gender ?? 'Female')} alt={`${character?.gender ?? 'Female'} ${character?.class ?? 'Shadow Assassin'}`} /><img className="inventory-portrait-frame" src={inventoryArt.portrait} alt="" /><strong>{character?.name ?? 'Your character'}</strong><span>{character?.class}</span></div><div className="inventory-side-slots">{equipmentSlots.slice(5).map(slot => renderSlot(slot))}</div><div className="inventory-level"><progress value={character?.xp ?? 0} max={xpRequired(character?.level ?? 1)} /><span>Level {character?.level ?? 1} · {character?.xp ?? 0} / {xpRequired(character?.level ?? 1)} XP</span></div></div>
      {character && <AttributePanel character={character} busy={busy} act={act} compact />}
    </div><div className="inventory-backpack-column">
      <div className="backpack-heading"><h3><Backpack />Backpack</h3><span>{items.length} / {backpackCapacity}</span></div>
      <p className="inventory-hint">{selectedIsInPack ? <><ArrowUp aria-hidden="true" />{`${selected?.name} selected — tap its glowing slot to equip.`}</> : <><ArrowUp aria-hidden="true" />Tap or drag gear onto a slot. <ArrowUp aria-hidden="true" /> marks an upgrade over what you wear.</>}</p>
      <div className="inventory-filters">
        <label>Category<select aria-label="Filter by category" value={category} onChange={(event) => { setCategory(event.target.value as CategoryFilter); setBackpackPage(0); }}><option value="all">All</option><option value="weapon">Weapons</option><option value="armor">Armour</option><option value="accessory">Accessories</option></select></label>
        <label>Rarity<select aria-label="Filter by rarity" value={rarity} onChange={(event) => { setRarity(event.target.value as RarityFilter); setBackpackPage(0); }}><option value="all">All</option><option value="Common">Common</option><option value="Uncommon">Uncommon</option><option value="Rare">Rare</option><option value="Epic">Epic</option></select></label>
        <label>Sort<select aria-label="Sort backpack" value={sort} onChange={(event) => { setSort(event.target.value as SortMode); setBackpackPage(0); }}><option value="stored">Stored</option><option value="rarity">Rarity</option><option value="bonus">Power</option><option value="name">Name</option></select></label>
        {(category !== 'all' || rarity !== 'all' || sort !== 'stored') && <Button variant="ghost" className="filter-reset" onClick={() => { setCategory('all'); setRarity('all'); setSort('stored'); setBackpackPage(0); }}>Reset</Button>}
      </div>
      {notice && <p className="inventory-notice" role="alert">{notice}</p>}
      <div className="backpack-grid">{Array.from({ length: backpackCapacity }, (_, index) => {
        const item = visibleItems[page * backpackCapacity + index];
        const slotNumber = page * backpackCapacity + index + 1;
        const worn = item ? equipment[item.slot] : undefined;
        const upgrade = !!item && (!worn || item.bonus > worn.bonus);
        const feedsDust = !!item && item.stat === primaryKey;
        return <Button variant="ghost" key={item?.id ?? `empty-${slotNumber}`} className={`backpack-cell ${item ? `rarity-${item.rarity}` : 'empty'} ${chosen?.id === item?.id && item ? 'selected' : ''}`} title={item ? `${item.rarity} ${item.name} · +${item.bonus} ${(item.stat ?? 'str').toUpperCase()}${upgrade ? ' · Upgrade' : ''}` : `Empty backpack space ${slotNumber}`} aria-label={item ? `Inspect ${item.name}` : `Empty backpack space ${slotNumber}`} disabled={!item} draggable={!!item} onDragStart={(event) => { if (!item) return; setDragging(item); event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => { setDragging(null); setDropTarget(null); }} onClick={() => { if (item) chooseItem(item); }}>{item ? <img src={equipmentImage(item)} alt={item.name} /> : <span>{slotNumber}</span>}{upgrade && <ArrowUp className="upgrade-mark" aria-hidden="true" />}{feedsDust && <Droplets className="dust-mark" aria-hidden="true" />}</Button>;
      })}</div>
      {pages > 1 && <div className="item-pagination"><Button variant="ghost" size="icon" aria-label="Previous stored items" disabled={page === 0} onClick={() => setBackpackPage(page - 1)}><ChevronLeft /></Button><span>Surplus gear · {page + 1} / {pages}</span><Button variant="ghost" size="icon" aria-label="Next stored items" disabled={page === pages - 1} onClick={() => setBackpackPage(page + 1)}><ChevronRight /></Button></div>}
      {items.length === 0 && <p className="inventory-empty">Your pack is empty. Visit the Weapon Shop or the Magic Shop, or win gear from a mission.</p>}
      {items.length > 0 && visibleItems.length === 0 && <p className="inventory-empty">No gear matches these filters. <Button variant="ghost" onClick={() => { setCategory('all'); setRarity('all'); setBackpackPage(0); }}>Show everything</Button></p>}
      {character && potionDefinitions.some(p => (character.potion_inventory?.[p.stat] ?? 0) > 0) && <div className="inventory-potions">{potionDefinitions.filter(p => (character.potion_inventory?.[p.stat] ?? 0) > 0).map(p => <Button variant="outline" key={p.stat} title={`Drink ${p.name}`} aria-label={`Drink ${p.name}`} disabled={busy || !!character.activity || (character.potion_buffs?.[p.stat]?.remaining ?? 0) > 0} onClick={() => act('potionuse', { stat: p.stat })}><img src={potionArt[p.stat]} alt="" /><span>{character.potion_inventory[p.stat]}</span><FlaskConical /></Button>)}</div>}
    </div></div>
    {chosen && <div className="item-drawer" role="dialog" aria-label="Item details">
      <div className={`item-inspector rarity-${chosen.rarity}`}>
        <img src={equipmentImage(chosen)} alt={chosen.name} />
        <div className="item-inspector-body">
          <span className="item-rarity">{chosen.rarity} · {chosen.slot}</span>
          <h3>{chosen.name}</h3>
          <p>Level {chosen.level} · +{chosen.bonus} {(chosen.stat ?? 'str').toUpperCase()}</p>
          {quality?.label && <p className="item-quality"><Sparkles />{quality.label} forging · +{quality.extra} extra {(chosen.stat ?? 'str').toUpperCase()}</p>}
          {chosen.stat === primaryKey && <span className="blood-dust-mark"><Droplets /><span>Feeds your Blood Dust</span></span>}
          {compared && <p className={`item-compare ${delta >= 0 ? 'is-upgrade' : 'is-downgrade'}`}>{delta >= 0 ? <ArrowUp /> : <ArrowDown />}{delta >= 0 ? 'Upgrade' : 'Downgrade'} · equipped +{compared.bonus} {(compared.stat ?? 'str').toUpperCase()}</p>}
          {chosen.equipped && <p className="item-compare is-equipped"><Check />Equipped</p>}
        </div>
        <div className="item-inspector-actions">
          <Button className="gothic-button" disabled={busy} onClick={() => { setSale(false); if (chosen.equipped) { setPendingEquip(null); act('equip', { id: chosen.id }); } else { requestEquip(chosen); } }}>{chosen.equipped ? <ArrowDown /> : <ArrowUp />}{chosen.equipped ? 'Unequip' : 'Equip'}</Button>
          {chosen.equipped
            ? <Button variant="outline" disabled title="Unequip this piece before selling it"><Coins />Unequip to sell</Button>
            : <Button variant="outline" disabled={busy} onClick={() => { setSale(true); setPendingEquip(null); }}><Coins />Sell · {chosen.sell}</Button>}
          <Button variant="ghost" size="icon" aria-label="Close item details" onClick={() => { setSelected(null); setSale(false); setPendingEquip(null); setNotice(''); }}><X /></Button>
        </div>
      </div>
      {compared && <div className="compare-panel">
        <div className="compare-side">
          <span className="compare-label">Equipped</span>
          <img src={equipmentImage(compared)} alt={compared.name} />
          <strong>{compared.name}</strong>
          <small>{compared.rarity} · +{compared.bonus} {(compared.stat ?? 'str').toUpperCase()}</small>
        </div>
        <div className={`compare-side ${delta >= 0 ? 'is-upgrade' : 'is-downgrade'}`}>
          <span className="compare-label">Selected</span>
          <img src={equipmentImage(chosen)} alt={chosen.name} />
          <strong>{chosen.name}</strong>
          <small>{chosen.rarity} · +{chosen.bonus} {(chosen.stat ?? 'str').toUpperCase()}</small>
        </div>
        <p className={`compare-result ${delta >= 0 ? 'is-upgrade' : 'is-downgrade'}`}>{delta >= 0 ? <ArrowUp /> : <ArrowDown />}{delta >= 0 ? '+' : '−'}{Math.abs(delta)} {(chosen.stat ?? 'str').toUpperCase()} {delta >= 0 ? 'gain' : 'loss'}</p>
      </div>}
      {pendingEquip && <div className="equip-confirm" role="alertdialog" aria-label="Confirm weaker equipment">
        <p>{pendingEquip.name} is weaker than the worn {equipment[pendingEquip.slot]?.name}. Equip it anyway?</p>
        <Button variant="outline" onClick={() => setPendingEquip(null)}>Keep current</Button>
        <Button className="gothic-button" disabled={busy} onClick={() => { act('equip', { id: pendingEquip.id }); setPendingEquip(null); }}><ArrowUp />Equip anyway</Button>
      </div>}
      {sale && !chosen.equipped && <div className="sale-confirm"><p>Sell {chosen.name} for {chosen.sell} Gold?</p><Button variant="outline" onClick={() => setSale(false)}>Keep</Button><Button className="gothic-button" disabled={busy} onClick={() => { act('sell', { id: chosen.id, confirmed: true }); setSale(false); setSelected(null); }}><Coins />Confirm sale</Button></div>}
    </div>}
  </section>;
  function renderSlot(slot: string) {
    const item = equipment[slot];
    const Icon = ({ 'Main Hand': Sword, Chest: Shirt, Boots: Footprints, Gloves: Hand, Head: Crown, Amulet: Gem, Ring: Circle, Talisman: Scroll, Cloak: Shirt, 'Off-Hand / Relic': Gem } as Record<string, typeof Shield>)[slot] ?? Shield;
    const canDrop = !!dragging && dragging.slot === slot;
    const invalidDrop = !!dragging && dragging.slot !== slot;
    const awaiting = selectedIsInPack && selected?.slot === slot;
    return <Button
      variant="ghost"
      key={slot}
      className={`loadout-slot ${item ? `rarity-${item.rarity}` : 'empty'} ${canDrop ? 'drop-valid' : ''} ${invalidDrop ? 'drop-invalid' : ''} ${awaiting ? 'awaiting-slot' : ''} ${dropTarget === slot ? 'is-drop-target' : ''}`}
      title={item ? `${item.name} · ${slot}` : `${slot}${awaiting ? ' — tap to equip the selected item' : ''}`}
      aria-label={item ? `Inspect equipped ${item.name}` : `Equip ${slot}`}
      draggable={false}
      onDragEnter={(event) => { event.preventDefault(); setDropTarget(slot); }}
      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = dragging?.slot === slot ? 'move' : 'none'; }}
      onDragLeave={() => setDropTarget((current) => current === slot ? null : current)}
      onDrop={(event) => dropOnSlot(event, slot)}
      onClick={() => {
        setSale(false);
        if (awaiting && selected) { requestEquip(selected); return; }
        if (item) { chooseItem(item); return; }
        const fits = items.find((entry) => entry.slot === slot);
        if (fits) { chooseItem(fits); return; }
        if (selectedIsInPack) setNotice(`${selected?.name} does not fit the ${slot} position.`);
      }}
    ><span className="slot-label">{slot === 'Off-Hand / Relic' ? 'Relic' : slot}</span>{item ? <img src={equipmentImage(item)} alt={item.name} /> : <Icon />}{item && <Check className="equipped-check" />}{awaiting && <span className="slot-awaiting">Tap to equip</span>}</Button>;
  }
}
