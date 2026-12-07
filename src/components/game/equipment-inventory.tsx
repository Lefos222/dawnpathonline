import { useState } from 'react';
import { Backpack, Coins, Shield, X, Check, ArrowUp, ArrowDown, Sword, Shirt, Footprints, Hand, Crown, Gem, Circle, Scroll, FlaskConical, Droplets, Sparkles, ChevronLeft, ChevronRight, User, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait, equipmentImage } from '@/lib/game-assets';
import { potionArt } from '@/lib/adventure-assets';
import { vaultArt } from '@/lib/inventory-v3-assets';
import { AttributePanel } from './attribute-panel';
import { Currency } from './currency';
import { equipmentSlots, backpackCapacity, potionDefinitions, xpRequired, classPrimaryStat, statDefinitions, itemStats, itemStatLabel, itemPower, type Character, type GameItem } from '@/lib/game-rules';
import { gearQuality } from '@/lib/gear-quality';

const slotIcons: Record<string, typeof Shield> = { 'Main Hand': Sword, Chest: Shirt, Boots: Footprints, Gloves: Hand, Head: Crown, Amulet: Gem, Ring: Circle, Talisman: Scroll, Cloak: Shirt, 'Off-Hand / Relic': Gem };
const shortSlot = (slot: string) => slot === 'Off-Hand / Relic' ? 'Relic' : slot;
type Pane = 'hero' | 'worn' | 'bag';

/**
 * The armoury chest: the hero stands in the arch on the left, what they wear is listed
 * piece by piece in the middle, and the backpack with its item card sits on the right.
 * On a phone the three parts become tabs. Every change still goes through the game.
 */
export function EquipmentInventory({ character, busy, act }: { character: Character | null; busy: boolean; act: (action: 'equip' | 'sell' | 'potionuse' | 'attribute' | 'point', payload: Record<string, string | number | boolean>) => void }) {
  const [selected, setSelected] = useState<GameItem | null>(null);
  const [sale, setSale] = useState(false);
  const [pane, setPane] = useState<Pane>('hero');
  const [backpackPage, setBackpackPage] = useState(0);
  const equipment = character?.equipment ?? {};
  const items = character?.inventory ?? [];
  const pages = Math.max(1, Math.ceil(items.length / backpackCapacity));
  const page = Math.min(backpackPage, pages - 1);
  const chosen = selected ? (items.find(i => i.id === selected.id) ?? Object.values(equipment).find(i => i.id === selected.id) ?? null) : null;
  const primaryKey = character ? classPrimaryStat[character.class] : undefined;
  const primaryName = statDefinitions.find(stat => stat.key === primaryKey)?.name ?? 'Strength';
  const equippedInSlot = chosen ? equipment[chosen.slot] : undefined;
  const compared = equippedInSlot && equippedInSlot.id !== chosen?.id ? equippedInSlot : null;
  const delta = compared && chosen ? itemPower(chosen) - itemPower(compared) : 0;
  const quality = chosen ? gearQuality(chosen) : null;
  const worn = Object.values(equipment);
  const gearPower = worn.reduce((total, item) => total + itemPower(item), 0);
  const level = character?.level ?? 1;
  const pick = (item: GameItem) => { setSelected(item); setSale(false); };
  const potions = character ? potionDefinitions.filter(p => (character.potion_inventory?.[p.stat] ?? 0) > 0) : [];

  return <section className={`inventory-vault hero-vault vault-pane-${pane}`}>
    <div className="vault-tabs" role="tablist" aria-label="Inventory sections">
      <Button variant="ghost" role="tab" aria-selected={pane === 'hero'} onClick={() => setPane('hero')}><User />Hero</Button>
      <Button variant="ghost" role="tab" aria-selected={pane === 'worn'} onClick={() => setPane('worn')}><Shield />Worn</Button>
      <Button variant="ghost" role="tab" aria-selected={pane === 'bag'} onClick={() => setPane('bag')}><Backpack />Backpack</Button>
    </div>
    <div className="vault-body">
      <div className="vault-hero">
        <div className="vault-arch">
          <img className="vault-portrait" src={characterPortrait(character?.class ?? 'Shadow Assassin', character?.gender ?? 'Female')} alt={`${character?.gender ?? 'Female'} ${character?.class ?? 'Shadow Assassin'}`} />
          <img className="vault-arch-frame" src={vaultArt.arch} alt="" />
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
        <div className="vault-slots">{equipmentSlots.map(slot => {
          const item = equipment[slot];
          const Icon = slotIcons[slot] ?? Shield;
          return <Button variant="ghost" key={slot} className={`vault-slot ${item ? `rarity-${item.rarity}` : 'empty'} ${chosen && chosen.id === item?.id ? 'selected' : ''}`} title={item ? `${item.name} · ${itemStatLabel(item)}` : slot} aria-label={item ? `Inspect equipped ${item.name}` : `Equip ${slot}`} onClick={() => { setSale(false); if (item) setSelected(item); else { const fits = items.find(i => i.slot === slot); if (fits) { setSelected(fits); setPane('bag'); } } }}>
            <span className="vault-box">{item ? <img src={equipmentImage(item)} alt={item.name} /> : <Icon />}</span>
            <span className="vault-slot-text"><small>{shortSlot(slot)}</small><strong>{item ? item.name : 'Empty'}</strong>{item && <em>{itemStatLabel(item)}</em>}</span>
          </Button>;
        })}</div>
        {character && <AttributePanel character={character} busy={busy} act={act} compact />}
      </div>

      <div className="vault-bag">
        <h3><Backpack />Backpack<span>{items.length} / {backpackCapacity}</span></h3>
        <div className="vault-grid">{Array.from({ length: backpackCapacity }, (_, index) => {
          const item = items[page * backpackCapacity + index];
          const wornNow = item ? equipment[item.slot] : undefined;
          const upgrade = !!item && (!wornNow || itemPower(item) > itemPower(wornNow));
          const feedsDust = !!item && itemStats(item).some(stat => stat.stat === primaryKey);
          return <Button variant="ghost" key={item?.id ?? index} className={`vault-cell ${item ? `rarity-${item.rarity}` : 'empty'} ${chosen?.id === item?.id && item ? 'selected' : ''}`} title={item ? `${item.rarity} ${item.name} · ${itemStatLabel(item)}${upgrade ? ' · Upgrade' : ''}` : `Empty backpack space ${index + 1}`} aria-label={item ? `Inspect ${item.name}` : `Empty backpack space ${index + 1}`} disabled={!item} onClick={() => { if (item) pick(item); }}>
            {item && <img src={equipmentImage(item)} alt={item.name} />}
            {upgrade && <ArrowUp className="upgrade-mark" aria-hidden="true" />}
            {feedsDust && <Droplets className="dust-mark" aria-hidden="true" />}
          </Button>;
        })}</div>
        {pages > 1 && <div className="item-pagination"><Button variant="ghost" size="icon" aria-label="Previous stored items" disabled={page === 0} onClick={() => setBackpackPage(page - 1)}><ChevronLeft /></Button><span>Surplus gear · {page + 1} / {pages}</span><Button variant="ghost" size="icon" aria-label="Next stored items" disabled={page === pages - 1} onClick={() => setBackpackPage(page + 1)}><ChevronRight /></Button></div>}
        {character && potions.length > 0 && <div className="vault-potions">{potions.map(p => <Button variant="outline" key={p.stat} title={`Drink ${p.name}`} aria-label={`Drink ${p.name}`} disabled={busy || !!character.activity || (character.potion_buffs?.[p.stat]?.remaining ?? 0) > 0} onClick={() => act('potionuse', { stat: p.stat })}><img src={potionArt[p.stat]} alt="" /><span>{character.potion_inventory[p.stat]}</span><FlaskConical /></Button>)}</div>}

        {chosen ? <div className={`vault-card rarity-${chosen.rarity}`} role="dialog" aria-label="Item details">
          <div className="vault-card-head">
            <span className="vault-box"><img src={equipmentImage(chosen)} alt={chosen.name} /></span>
            <div><span className="item-rarity">{chosen.rarity} · {chosen.slot}</span><h3>{chosen.name}</h3></div>
            <Button variant="ghost" size="icon" aria-label="Close item details" onClick={() => { setSelected(null); setSale(false); }}><X /></Button>
          </div>
          <p>Level {chosen.level} · {itemStatLabel(chosen)}</p>
          {quality?.label && <p className="item-quality"><Sparkles />{quality.label} forging · +{quality.extra} extra {(chosen.stat ?? 'str').toUpperCase()}</p>}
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
        </div> : <p className="vault-hint">Choose a piece to see what it does, wear it or sell it.</p>}
      </div>
    </div>
  </section>;
}
