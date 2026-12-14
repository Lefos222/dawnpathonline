import { useState } from 'react';
import { Check, X, UserPlus, Send, UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait } from '@/lib/game-assets';
import type { SocialState } from '@/lib/social-types';
import { ListPagination } from './list-pagination';

export type FriendAction = 'friendrequest' | 'friendaccept' | 'frienddecline' | 'friendremove';
/** Friend list inside the Raven Post: send a request by name, answer incoming ones, write to friends. */
export function FriendsPanel({ data, busy, run, onWrite }: { data: SocialState; busy: boolean; run: (action: FriendAction, payload: Record<string, string>) => Promise<void>; onWrite: (name: string) => void }) {
  const [name, setName] = useState(''); const [page, setPage] = useState(0);
  const rows = [...data.friends].sort((a, b) => Number(b.status === 'pending' && b.incoming) - Number(a.status === 'pending' && a.incoming));
  return <div className="friends-panel">
    <form className="guild-create" onSubmit={e => { e.preventDefault(); void run('friendrequest', { name }).then(() => setName('')); }}>
      <input aria-label="Player to befriend" placeholder="Player name" minLength={3} maxLength={16} required value={name} onChange={e => setName(e.target.value)} />
      <Button className="gothic-button" type="submit" disabled={busy || name.trim().length < 3}><UserPlus />Send request</Button>
    </form>
    <div className="guild-members friends-list">{rows.length ? rows.slice(page * 3, page * 3 + 3).map(f => <div key={f.id}>
      <img src={characterPortrait(f.class, f.gender)} alt={f.class} />
      <strong>{f.name}</strong>
      <span>{f.class} · Lv. {f.level}{f.status === 'pending' ? f.incoming ? ' · wants to be your friend' : ' · request sent' : ''}</span>
      {f.status === 'pending' && f.incoming ? <>
        <Button className="gothic-button" disabled={busy} onClick={() => void run('friendaccept', { id: f.id })}><Check />Accept</Button>
        <Button variant="outline" disabled={busy} onClick={() => void run('frienddecline', { id: f.id })}><X />Decline</Button>
      </> : <>
        {f.status === 'accepted' && <Button variant="outline" size="icon" aria-label={`Write to ${f.name}`} onClick={() => onWrite(f.name)}><Send /></Button>}
        <Button variant="outline" size="icon" aria-label={f.status === 'accepted' ? `Remove ${f.name}` : `Cancel request to ${f.name}`} disabled={busy} onClick={() => void run('friendremove', { id: f.id })}><UserMinus /></Button>
      </>}
    </div>) : <p>No friends yet. Send a request by player name.</p>}</div>
    <ListPagination page={page} pages={Math.ceil(rows.length / 3)} onPage={setPage} label="friends" />
  </div>;
}
