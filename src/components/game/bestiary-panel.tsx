import { ScrollText } from 'lucide-react';
import { useState } from 'react';
import { bestiary } from '@/lib/bestiary';
import { ListPagination } from './list-pagination';

const PER_PAGE = 4;
/** Field notes on every creature of the Catacombs; creatures not yet met on the road stay hidden. */
export function BestiaryPanel({ progress }: { progress: number }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(bestiary.length / PER_PAGE);
  return <section className="bestiary-panel">
    <div className="section-header"><div><ScrollText /><h2>The Bestiary</h2></div><span className="section-count">{Math.min(progress + 1, bestiary.length)} / {bestiary.length} creatures recorded</span></div>
    <div className="bestiary-grid">{bestiary.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).map(entry => {
      const known = entry.index <= progress;
      return <article className={`bestiary-card ${known ? '' : 'is-unknown'}`} key={entry.name}>
        <img src={entry.image} alt={known ? entry.name : 'Unknown creature'} />
        <div className="bestiary-body">
          <span className="eyebrow">{entry.region} · Stage {entry.index + 1}</span>
          <h3>{known ? entry.name : '???'}</h3>
          <p className="bestiary-lore">{known ? entry.lore : 'Not yet met on the road.'}</p>
        </div>
      </article>;
    })}</div>
    <ListPagination page={page} pages={pages} onPage={setPage} label="bestiary" />
  </section>;
}
