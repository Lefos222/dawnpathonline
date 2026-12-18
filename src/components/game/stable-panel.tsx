import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, ChevronRight, Footprints, Lock, PawPrint, Plus, Rabbit, Sparkles, Swords, Utensils } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { gameAction } from '@/lib/game.functions';
import { gearImages, monsters } from '@/lib/game-assets';
import { steeds, type Character, type GameResponse } from '@/lib/game-rules';
import { petAdventureBlood, petAdventureGold, petAdventureSeconds, petAdventureXp, petByKey, petDefinitions, petFeedCost, petMaxLevel, petPortrait, petTrailName, type PetKey } from '@/lib/pet-rules';
import { Currency } from './currency';

export type StableAction = 'mount' | 'petadopt' | 'petfeed' | 'petselect' | 'petadventure';
type StableRun = (action: StableAction, payload?: Record<string, string | number | boolean>) => Promise<GameResponse | undefined>;
type StableTab = 'steeds' | 'companions' | 'trail';

/** Steeds and the permanent companion trail share the Stable without sharing progression rules. */
export function StablePanel({ character, busy, now, run }: { character: Character | null; busy: boolean; now: number; run: StableRun }) {
  const [tab, setTab] = useState<StableTab>('companions');
  if (!character) return null;
  return <section className="content-section stable-screen companion-stable">
    <div className="section-header"><div><PawPrint /><h2>The Midnight Stable</h2></div><span className="section-count">Steeds · companions · the endless Pet Trail</span></div>
    <div className="collection-tabs stable-tabs" role="tablist" aria-label="Stable views">
      <Button variant="ghost" role="tab" aria-selected={tab === 'steeds'} onClick={() => setTab('steeds')}><Rabbit />Steeds</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === 'companions'} onClick={() => setTab('companions')}><PawPrint />Companions</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === 'trail'} onClick={() => setTab('trail')}><Footprints />Pet Trail</Button>
    </div>
    {tab === 'steeds' ? <Steeds character={character} busy={busy} run={run} /> : <Companions character={character} busy={busy} now={now} run={run} trail={tab === 'trail'} onTrail={() => setTab('trail')} onChoose={() => setTab('companions')} />}
  </section>;
}

function Steeds({ character, busy, run }: { character: Character; busy: boolean; run: StableRun }) {
  return <div className="stable-steeds">
    {character.mount && <div className="mount-active"><Check />{character.mount.name}<span>Active until {new Date(character.mount.expires).toLocaleDateString()}</span></div>}
    <div className="shop-grid">{steeds.map(mount => <article className="shop-item" key={mount.name}>
      <img className="equipment-image" loading="lazy" src={gearImages[mount.art]} alt={mount.name} />
      <h3>{mount.name}</h3><p>{mount.speed}% shorter mission time</p>
      <div className="shop-price">{mount.gold > 0 && <span><Currency amount={mount.gold} /></span>}{mount.stones > 0 && <span><Currency kind="petals" amount={mount.stones} /></span>}</div>
      <Button className="gothic-button" disabled={busy} onClick={() => void run('mount', { mount: mount.name })}>Rent mount<Plus /></Button>
    </article>)}</div>
  </div>;
}

function Companions({ character, busy, now, run, trail, onTrail, onChoose }: { character: Character; busy: boolean; now: number; run: StableRun; trail: boolean; onTrail: () => void; onChoose: () => void }) {
  const read = useServerFn(gameAction);
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['dawn-pets', character.id], queryFn: () => read({ data: { action: 'petstate', payload: {} } }), refetchOnWindowFocus: false });
  const pets = query.data?.pets ?? [];
  const stage = character.pet_stage ?? 0;
  const active = petByKey(character.active_pet);
  const activeLevel = pets.find(pet => pet.key === character.active_pet)?.level ?? 1;
  async function act(action: Exclude<StableAction, 'mount'>, pet?: PetKey) {
    const response = await run(action, pet ? { pet } : {});
    if (response) qc.setQueryData(['dawn-pets', character.id], response);
  }
  if (trail) return <PetTrail character={character} busy={busy} now={now} stage={stage} active={active} activeLevel={activeLevel} onChoose={onChoose} onStart={() => void act('petadventure')} />;
  return <div className="companion-collection">
    <div className="companion-intro"><PawPrint /><p>Clear Pet Trail battles to discover companions. Feed them Gold to strengthen their bond and their trail perk.</p><Button variant="outline" onClick={onTrail}><Footprints />Open Pet Trail</Button></div>
    {query.isPending ? <p>Listening for wings in the dark…</p> : query.error ? <div className="game-error" role="alert">The companions could not be found.<Button variant="outline" onClick={() => void query.refetch()}>Try again</Button></div> : <div className="companion-grid">{petDefinitions.map(pet => {
      const owned = pets.find(row => row.key === pet.key);
      const locked = stage < pet.unlock;
      const selected = character.active_pet === pet.key;
      const cost = petFeedCost(character.level, owned?.level ?? 1);
      return <article className={`companion-card ${selected ? 'is-active' : ''} ${locked ? 'is-locked' : ''}`} key={pet.key}>
        <div className="companion-portrait"><img loading="lazy" width={512} height={512} src={petPortrait(pet.key)} alt={locked ? 'Undiscovered companion' : pet.name} />{selected && <span><Check />Active</span>}</div>
        <div className="companion-copy"><span className="eyebrow">{pet.epithet}</span><h3>{locked ? 'Unknown companion' : pet.name}</h3><p>{locked ? `Reach Pet Trail stage ${pet.unlock + 1} to discover this companion.` : pet.lore}</p><small>{pet.perk}</small></div>
        {owned ? <div className="companion-actions"><strong>Bond {owned.level} / {petMaxLevel}</strong><Button variant="outline" disabled={busy || selected} onClick={() => void act('petselect', pet.key)}>{selected ? <><Check />Following you</> : 'Choose companion'}</Button><Button className="gothic-button" disabled={busy || owned.level >= petMaxLevel || character.gold < cost} onClick={() => void act('petfeed', pet.key)}><Utensils />{owned.level >= petMaxLevel ? 'Bond complete' : 'Feed & train'}<Currency amount={cost} /></Button></div>
          : <Button className="gothic-button" disabled={busy || locked} onClick={() => void act('petadopt', pet.key)}>{locked ? <><Lock />Stage {pet.unlock + 1} required</> : <><PawPrint />Discover {pet.name}</>}</Button>}
      </article>;
    })}</div>}
    {active && <div className="active-companion-strip"><img loading="lazy" width={512} height={512} src={petPortrait(active.key)} alt="" /><span>Your companion: <strong>{active.name}</strong> · Bond {activeLevel}</span><Button variant="ghost" onClick={onTrail}>Continue the trail<ChevronRight /></Button></div>}
  </div>;
}

function PetTrail({ character, busy, now, stage, active, activeLevel, onChoose, onStart }: { character: Character; busy: boolean; now: number; stage: number; active: ReturnType<typeof petByKey>; activeLevel: number; onChoose: () => void; onStart: () => void }) {
  const foe = monsters[stage % monsters.length] ?? monsters[0];
  const nextPet = petDefinitions.find(pet => pet.unlock > stage);
  const nodes = [Math.max(0, stage - 1), Math.max(1, stage), Math.max(2, stage + 1)];
  if (!active) return <div className="pet-trail-empty"><Footprints /><h3>The trail waits for a companion</h3><p>Discover Ashwing in the Companions view, then return here to begin.</p><Button className="gothic-button" onClick={onChoose}><PawPrint />Choose a companion</Button></div>;
  const gold = petAdventureGold(character.level, stage, active.key, activeLevel, now);
  const xp = petAdventureXp(character.level, stage, active.key, activeLevel, now);
  const seconds = petAdventureSeconds(stage, active.key, activeLevel);
  return <div className="pet-trail">
    <div className="pet-trail-companion"><img width={512} height={512} src={petPortrait(active.key)} alt={active.name} /><div><span className="eyebrow">Your trail companion</span><h3>{active.name} · Bond {activeLevel}</h3><p>{active.perk}</p></div><Button variant="outline" onClick={onChoose}>Change</Button></div>
    <ol className="pet-trail-nodes" aria-label="Pet Trail stages">{nodes.map(node => <li className={node < stage ? 'is-cleared' : node === stage ? 'is-current' : 'is-locked'} key={node}><span>{node < stage ? <Check /> : node === stage ? <Swords /> : <Lock />}</span><strong>Stage {node + 1}</strong><small>{petTrailName(node)}</small></li>)}</ol>
    <div className="pet-trail-encounter">
      {foe && <img src={foe.image} alt={foe.name} />}
      <div><span className="eyebrow">Endless path · Stage {stage + 1}</span><h3>{foe?.name ?? 'Unknown horror'}</h3><p>{active.name} joins your hero in a real battle. Victory opens the next stage and can award equipment.</p><div className="pet-trail-rewards"><Currency amount={gold} /><span><Sparkles />{xp} XP</span><span>{petAdventureBlood} Blood · {Math.ceil(seconds / 60)} min</span></div><Button className="gothic-button" disabled={busy || !!character.activity || character.blood_energy < petAdventureBlood} onClick={onStart}><Footprints />{character.activity ? 'Finish current activity' : 'Begin pet adventure'}<ChevronRight /></Button></div>
    </div>
    <div className="pet-next-discovery">{nextPet ? <><PawPrint /><span>Next discovery: <strong>{nextPet.name}</strong> after clearing stage {nextPet.unlock}.</span><progress aria-label={`Progress towards ${nextPet.name}`} value={Math.min(stage, nextPet.unlock)} max={nextPet.unlock} /></> : <><Check /><span>Every companion discovered. The trail continues without an end.</span></>}</div>
  </div>;
}
