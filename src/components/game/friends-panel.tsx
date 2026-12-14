import { useEffect, useRef, useState } from 'react';
import { Check, X, UserPlus, Send, UserMinus, MessageCircle, ArrowLeft, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait } from '@/lib/game-assets';
import { friendChatLimit, type Friend, type SocialState } from '@/lib/social-types';

export type FriendAction = 'friendrequest' | 'friendaccept' | 'frienddecline' | 'friendremove' | 'friendchat' | 'friendseen';
type Run = (action: FriendAction, payload: Record<string, string>) => Promise<void>;
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** Friends inside the Raven Post: requests to answer, requests sent, and a private chat with each friend. */
export function FriendsPanel({ data, busy, run, onWrite }: { data: SocialState; busy: boolean; run: Run; onWrite: (name: string) => void }) {
  const [name, setName] = useState(''); const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState(''); const [removing, setRemoving] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const chats = data.chats ?? [];
  const incoming = data.friends.filter(f => f.status === 'pending' && f.incoming);
  const outgoing = data.friends.filter(f => f.status === 'pending' && !f.incoming);
  const friends = data.friends.filter(f => f.status === 'accepted').sort((a, b) => (b.unread ?? 0) - (a.unread ?? 0) || a.name.localeCompare(b.name));
  const open = friends.find(f => f.character_id === openId);
  const talk = open ? chats.filter(m => m.friend === open.character_id) : [];
  const unread = open?.unread ?? 0;
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [talk.length, openId]);
  // Opening a chat, or a new message arriving while it is open, marks that friend's messages as read.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (openId && unread > 0) void run('friendseen', { id: openId }).catch(() => undefined); }, [openId, unread]);
  const face = (f: Friend) => <img src={characterPortrait(f.class, f.gender)} alt="" />;

  if (open) return <div className="friends-panel friend-chat">
    <div className="friend-chat-head">
      <Button variant="outline" size="icon" aria-label="Back to friends" onClick={() => setOpenId(null)}><ArrowLeft /></Button>
      {face(open)}<div className="friend-who"><strong>{open.name}</strong><small>{open.class} · Lv. {open.level}</small></div>
      <Button variant="outline" size="icon" aria-label={`Write a letter to ${open.name}`} onClick={() => onWrite(open.name)}><Mail /></Button>
    </div>
    <div className="friend-chat-log" ref={log} role="log" aria-label={`Chat with ${open.name}`}>
      {talk.length ? talk.map(m => <p key={m.id} className={`friend-bubble ${m.mine ? 'mine' : ''}`}>{m.body}<time dateTime={m.created_at}>{clock(m.created_at)}</time></p>) : <p className="friend-empty">No messages yet. Say something to {open.name}.</p>}
    </div>
    <form className="friend-chat-form" onSubmit={e => { e.preventDefault(); const body = text.trim(); if (!body) return; setText(''); void run('friendchat', { id: open.character_id, body }); }}>
      <input aria-label={`Message to ${open.name}`} placeholder="Write a message…" maxLength={friendChatLimit} value={text} onChange={e => setText(e.target.value)} autoComplete="off" />
      <Button className="gothic-button" type="submit" disabled={!text.trim()}><Send />Send</Button>
    </form>
  </div>;

  return <div className="friends-panel">
    <form className="guild-create" onSubmit={e => { e.preventDefault(); void run('friendrequest', { name: name.trim() }).then(() => setName('')); }}>
      <input aria-label="Player to befriend" placeholder="Player name" minLength={3} maxLength={16} required value={name} onChange={e => setName(e.target.value)} />
      <Button className="gothic-button" type="submit" disabled={busy || name.trim().length < 3}><UserPlus />Add friend</Button>
    </form>
    <div className="friend-scroll">
      {incoming.length > 0 && <section className="friend-section"><h3>Requests for you ({incoming.length})</h3>{incoming.map(f => <div className="friend-row is-request" key={f.id}>
        {face(f)}<div className="friend-who"><strong>{f.name}</strong><small>{f.class} · Lv. {f.level} · wants to be your friend</small></div>
        <div className="friend-buttons">
          <Button className="gothic-button" disabled={busy} onClick={() => void run('friendaccept', { id: f.id })}><Check />Accept</Button>
          <Button variant="outline" disabled={busy} onClick={() => void run('frienddecline', { id: f.id })}><X />Decline</Button>
        </div></div>)}</section>}
      <section className="friend-section"><h3>Friends ({friends.length})</h3>{friends.length ? friends.map(f => { const last = [...chats].reverse().find(m => m.friend === f.character_id); return <div className="friend-row" key={f.id}>
        {face(f)}<div className="friend-who"><strong>{f.name}</strong><small>{last ? `${last.mine ? 'You: ' : ''}${last.body}` : `${f.class} · Lv. ${f.level}`}</small></div>
        <div className="friend-buttons">
          {removing === f.id ? <>
            <Button variant="outline" disabled={busy} onClick={() => { setRemoving(null); void run('friendremove', { id: f.id }); }}><UserMinus />Remove</Button>
            <Button variant="outline" onClick={() => setRemoving(null)}>Keep</Button>
          </> : <>
            <Button className="gothic-button" onClick={() => setOpenId(f.character_id)}><MessageCircle />Chat{f.unread ? <b className="friend-unread">{f.unread}</b> : null}</Button>
            <Button variant="outline" size="icon" aria-label={`Remove ${f.name}`} onClick={() => setRemoving(f.id)}><UserMinus /></Button>
          </>}
        </div></div>; }) : <p className="friend-empty">No friends yet. Add someone by their player name above.</p>}</section>
      {outgoing.length > 0 && <section className="friend-section"><h3>Requests you sent ({outgoing.length})</h3>{outgoing.map(f => <div className="friend-row" key={f.id}>
        {face(f)}<div className="friend-who"><strong>{f.name}</strong><small>{f.class} · Lv. {f.level} · waiting for an answer</small></div>
        <div className="friend-buttons"><Button variant="outline" disabled={busy} onClick={() => void run('friendremove', { id: f.id })}><X />Cancel</Button></div>
      </div>)}</section>}
    </div>
  </div>;
}
