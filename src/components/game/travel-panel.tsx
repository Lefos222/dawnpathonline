import { ChevronRight, Clock3, Compass, MapPin, ScrollText, Wine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { locationArt, referenceArt } from '@/lib/game-assets';

type Destination = { name: string; subtitle: string; art: string };
type Region = { id: string; label: string; items: Destination[] };

const hubArt = referenceArt.inn;
const cathedralArt = referenceArt.hub;
const artFor = (name: string, fallback = hubArt) => locationArt[name] ?? fallback;

const regions: Region[] = [
  {
    id: 'heartlands',
    label: 'The Heartlands',
    items: [
      { name: 'The Inn', subtitle: 'Contracts, the Coinkeeper and a guarded door.', art: hubArt },
      { name: 'Cathedral', subtitle: 'The daily offering and the gates of the realm.', art: cathedralArt },
      { name: 'The Sanctum', subtitle: 'Attributes, bloodline and the combat profile.', art: artFor('The Sanctum') },
    ],
  },
  {
    id: 'blood-district',
    label: 'The Blood District',
    items: [
      { name: 'Blood Arena', subtitle: 'Real duels against living rivals.', art: artFor('Blood Arena') },
      { name: 'The Armory', subtitle: 'The graveforger’s rotating weapon collection.', art: artFor('The Armory') },
      { name: 'The Alchemist', subtitle: 'Relics, elixirs and the magic shop.', art: artFor('The Alchemist') },
      { name: 'The Stable', subtitle: 'Companions that shorten every journey.', art: artFor('The Stable') },
    ],
  },
  {
    id: 'depths',
    label: 'Beneath the City',
    items: [
      { name: 'Abyssal Catacombs', subtitle: 'Eight regions of hunts and a living bestiary.', art: artFor('Abyssal Catacombs') },
    ],
  },
  {
    id: 'covenant',
    label: 'The Covenant',
    items: [
      { name: 'The Coven', subtitle: 'Guild registry, roster and upgrades.', art: artFor('The Coven') },
      { name: 'Hall of Fame', subtitle: 'Rankings, deeds and worn titles.', art: artFor('Hall of Fame') },
      { name: 'Mail', subtitle: 'Raven Post between the living.', art: artFor('Mail') },
    ],
  },
];

export function TravelPanel({ location, recent, onGo, onMissions }: { location: string; recent: string[]; onGo: (name: string) => void; onMissions: () => void }) {
  return <section className="travel-screen">
    <header className="travel-heading">
      <div><span className="character-overline">The eternal night</span><h2>World Map</h2><p>Every road in Dawn Path is a few heartbeats away. Choose a destination and the scene opens without a reload.</p></div>
      <div className="travel-actions">
        <Button variant="outline" onClick={() => onGo('The Inn')}><Wine />Return to the Inn</Button>
        <Button className="gothic-button" onClick={onMissions}><ScrollText />Open missions</Button>
      </div>
    </header>

    <div className="travel-current"><Compass /><span>You are in <strong>{location === 'Travel' ? 'the world map' : location}</strong></span></div>

    {recent.length > 0 && <div className="recent-travels">
      <span><Clock3 />Recent</span>
      {recent.slice(0, 4).map((name) => <Button variant="ghost" key={name} className="recent-chip" onClick={() => onGo(name)}>{name}<ChevronRight /></Button>)}
    </div>}

    <div className="travel-regions">{regions.map((region) => <div className="travel-region" key={region.id}>
      <div className="travel-region-heading"><span>{region.label}</span><i aria-hidden="true" /></div>
      <div className="travel-grid">{region.items.map((destination) => {
        const current = destination.name === location;
        return <article className={`travel-card ${current ? 'is-current' : ''}`} key={destination.name}>
          <img src={destination.art} alt={`${destination.name} scene`} />
          <div className="travel-card-body">
            <h3>{destination.name}</h3>
            <p>{destination.subtitle}</p>
            <Button variant={current ? 'outline' : 'ghost'} className={current ? '' : 'gothic-button'} disabled={current} onClick={() => onGo(destination.name)}>{current ? <><MapPin />You are here</> : <>Travel<ChevronRight /></>}</Button>
          </div>
        </article>;
      })}</div>
    </div>)}</div>
  </section>;
}
