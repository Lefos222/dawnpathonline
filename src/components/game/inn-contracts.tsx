import { Droplets as BloodDrop } from 'lucide-react';
import { Currency as PetalPrice } from './currency';
import { bloodRefillAmount, dailyBloodRefills, petalRefillCost, refillRemaining } from '@/lib/game-rules';
import { useState } from 'react';
import { Clock, Flame, Sparkles, ScrollText, X, Gift, Dices } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { missionDefinitions, missionGold, missionXp, backpackCapacity, type Character } from '@/lib/game-rules';
import { monsters, equipmentImage } from '@/lib/game-assets';
import { tavernGear, missionDropChance } from '@/lib/tavern-rules';
import { missionOffers, missionEpoch, innkeeperLine } from '@/lib/mission-variants';
import { weekendGold, weekendXp } from '@/lib/weekend-rules';

export function InnContracts({ character, busy, onClose, onAccept, onRefill }: { character: Character; busy: boolean; onClose: () => void; onRefill: () => void; onAccept: (id: number, contract: { name: string; look: number; lean: 'even' | 'gold' | 'xp' }) => void }) {
  const [index, setIndex] = useState(0);
  const [openedAt] = useState(() => Date.now());
  const [reroll, setReroll] = useState(0);
  const epoch = missionEpoch(openedAt);
  const offers = missionOffers(character.completed_missions, epoch, reroll);
  const offer = offers[index] ?? offers[0]!;
  const mission = missionDefinitions.find(m => m.id === offer.id) ?? missionDefinitions[0];
  const enemy = monsters[offer.variant.monster] ?? monsters[0];
  const drop = tavernGear.find(item => item.requiredLevel <= character.level);
  const line = innkeeperLine(epoch + reroll + character.completed_missions);
  const gold = weekendGold(missionGold(mission.gold, character.level, character.race, (offer.variant.lean ?? 'even')), Date.now());
  const lean = offer.variant.lean ?? 'even';
  const xp = weekendXp(missionXp(mission.xp, character.level, (offer.variant.lean ?? 'even')), Date.now());

  return <section className="inn-contracts tavern-board" role="dialog" aria-label="Innkeeper contracts">
    <header>
      <div><ScrollText /><h2>The Innkeeper’s contracts</h2></div>
      <Button variant="ghost" size="icon" aria-label="Close mission board" onClick={onClose}><X /></Button>
    </header>
    <p className="contract-innkeeper-line">“{line}”</p>
    <div className="contract-blood">
      <span><BloodDrop />Blood {character.blood_energy} / 100<small>{refillRemaining(character.refill_count)} of {dailyBloodRefills} cups left today</small></span>
      <Button variant="outline" aria-label={`Buy ${bloodRefillAmount} Blood`} disabled={busy || character.blood_energy >= 100 || refillRemaining(character.refill_count) <= 0 || character.bloodstones < petalRefillCost} onClick={onRefill}>+{bloodRefillAmount} Blood <PetalPrice kind="petals" amount={petalRefillCost} /></Button>
    </div>
    <div className="contract-tabs" role="tablist" aria-label="Contracts on offer">
      {offers.map((o, i) => { const m = missionDefinitions.find(d => d.id === o.id) ?? missionDefinitions[0]; const foe = monsters[o.variant.monster] ?? monsters[0]; return <Button variant="ghost" role="tab" key={`${o.id}-${i}`} aria-selected={i === index} aria-label={`${m.tier} contract`} onClick={() => setIndex(i)}><img src={foe?.image} alt="" /><span>{m.tier}<small>{m.minutes} min</small></span></Button>; })}
      <Button variant="ghost" size="icon" className="contract-shuffle" aria-label="Ask the Innkeeper for different contracts" title="Ask for different contracts" onClick={() => { setReroll(reroll + 1); setIndex(0); }}><Dices /></Button>
    </div>
    <article className="inn-contract-card" key={`${offer.id}-${offer.variant.name}-${reroll}`}>
      <img className="inn-contract-enemy" src={enemy?.image} alt={enemy?.name ?? 'Contract enemy'} />
      <div>
        <span className="contract-enemy-name">{enemy?.name}</span>
        <h3>{offer.variant.name}</h3>
        <p>{offer.variant.description}</p>
        <span className="contract-duration"><Clock />{mission.minutes} minutes{(offer.variant.lean ?? 'even') === 'gold' ? ' · Rich purse, little lore' : (offer.variant.lean ?? 'even') === 'xp' ? ' · Great lore, thin purse' : ''}</span>
        <div className="mission-rewards">
          <Currency amount={gold} />
          <span><Sparkles />{xp} XP</span>
          <span><Flame />{mission.energy} Blood</span>
        </div>
      </div>
    </article>
    <div className="contract-drop">
      {drop && <img src={equipmentImage(drop)} alt={drop.name} />}
      <span><Gift />{missionDropChance * 100}% gear drop on victory<small>Any class · {character.inventory.length < backpackCapacity ? 'Backpack space available' : 'Backpack full: sell an item first'}</small></span>
    </div>
    <Button className="gothic-button" disabled={busy || !!character.activity || character.blood_energy < mission.energy} onClick={() => onAccept(mission.id, { name: offer.variant.name, look: offer.variant.monster, lean: (offer.variant.lean ?? 'even') })}>
      <ScrollText />{character.activity ? 'Finish your current activity' : 'Accept contract'}
    </Button>
  </section>;
}
