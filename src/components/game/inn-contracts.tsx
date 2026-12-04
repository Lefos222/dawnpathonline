import { useState } from 'react';
import { Clock, Flame, Sparkles, ScrollText, ChevronLeft, ChevronRight, X, Gift, Dices } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { missionDefinitions, missionGoldBase, backpackCapacity, type Character } from '@/lib/game-rules';
import { monsters, equipmentImage } from '@/lib/game-assets';
import { tavernGear, missionDropChance } from '@/lib/tavern-rules';
import { missionOffers, missionEpoch, innkeeperLine } from '@/lib/mission-variants';

export function InnContracts({ character, busy, onClose, onAccept }: { character: Character; busy: boolean; onClose: () => void; onAccept: (id: number) => void }) {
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

  return <section className="inn-contracts" role="dialog" aria-label="Innkeeper contracts">
    <header>
      <div><ScrollText /><h2>The Innkeeper’s contracts</h2></div>
      <Button variant="ghost" size="icon" aria-label="Close mission board" onClick={onClose}><X /></Button>
    </header>
    <p className="contract-innkeeper-line">“{line}”</p>
    <div className="contract-pager">
      <Button variant="ghost" size="icon" aria-label="Previous contract" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft /></Button>
      <span>{index + 1} / {offers.length} · {mission.tier}</span>
      <Button variant="ghost" size="icon" aria-label="Next contract" disabled={index === offers.length - 1} onClick={() => setIndex(index + 1)}><ChevronRight /></Button>
      <Button variant="ghost" size="icon" className="contract-shuffle" aria-label="Ask the Innkeeper for different contracts" title="Ask for different contracts" onClick={() => { setReroll(reroll + 1); setIndex(0); }}><Dices /></Button>
    </div>
    <article className="inn-contract-card" key={`${offer.id}-${offer.variant.name}-${reroll}`}>
      <img className="inn-contract-enemy" src={enemy?.image} alt={enemy?.name ?? 'Contract enemy'} />
      <div>
        <span className="contract-enemy-name">{enemy?.name}</span>
        <h3>{offer.variant.name}</h3>
        <p>{offer.variant.description}</p>
        <span className="contract-duration"><Clock />{mission.minutes} minutes</span>
        <div className="mission-rewards">
          <Currency amount={missionGoldBase + Math.floor(mission.gold * character.level * (character.race === 'Human' ? 1.03 : 1))} />
          <span><Sparkles />{mission.xp * character.level} XP</span>
          <span><Flame />{mission.energy} Blood</span>
        </div>
      </div>
    </article>
    <div className="contract-drop">
      {drop && <img src={equipmentImage(drop)} alt={drop.name} />}
      <span><Gift />{missionDropChance * 100}% gear drop on victory<small>Any class · {character.inventory.length < backpackCapacity ? 'Backpack space available' : 'Backpack full: sell an item first'}</small></span>
    </div>
    <Button className="gothic-button" disabled={busy || !!character.activity || character.blood_energy < mission.energy} onClick={() => onAccept(mission.id)}>
      <ScrollText />{character.activity ? 'Finish your current activity' : 'Accept contract'}
    </Button>
  </section>;
}
