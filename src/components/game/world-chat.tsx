import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { worldMessages, sendWorldMessage } from '@/lib/game.functions';

/** Where a chat list should rest: at its newest message, unless the reader has scrolled up to read older ones. */
export const chatStaysAtNewest = (scrollTop: number, clientHeight: number, scrollHeight: number) => scrollHeight - scrollTop - clientHeight < 48;

/** One world chat: a single list with the newest message at the bottom, scrolled like any chat. */
export function WorldChat({ userId, onSignIn }: { userId: string | null; onSignIn: () => void }) {
  const [open, setOpen] = useState(false); const [body, setBody] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const read = useServerFn(worldMessages); const send = useServerFn(sendWorldMessage); const qc = useQueryClient();
  const query = useQuery({ queryKey: ['world-chat', userId], queryFn: () => read(), enabled: !!userId && open });
  const list = useRef<HTMLDivElement | null>(null);
  const pinned = useRef(true);
  useEffect(() => {
    if (!userId || !open) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase.channel(`world-chat-${userId}-${crypto.randomUUID()}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'world_messages' }, () => {
      clearTimeout(timer); timer = setTimeout(() => void qc.invalidateQueries({ queryKey: ['world-chat', userId] }), 250);
    }).subscribe();
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [userId, open, qc]);
  const newest = query.data?.[query.data.length - 1]?.id;
  // New messages keep the list at the bottom, but never pull a reader away from older messages.
  useEffect(() => { const el = list.current; if (el && pinned.current) el.scrollTop = el.scrollHeight; }, [newest, open]);
  const submit = async () => {
    if (!body.trim() || busy) return;
    setBusy(true); setError('');
    try { await send({ data: { body } }); setBody(''); pinned.current = true; await query.refetch(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Message could not be sent.'); }
    finally { setBusy(false); }
  };
  if (!open) return <div className="world-chat"><Button variant="ghost" className="chat-toggle" onClick={() => { pinned.current = true; setOpen(true); }}><MessageCircle />World Chat</Button></div>;
  return <div className="world-chat is-open">
    <header><MessageCircle /><strong>World Chat</strong><Button variant="ghost" size="icon" aria-label="Close world chat" onClick={() => setOpen(false)}><X /></Button></header>
    <div className="chat-messages chat-stream" ref={list} aria-live="polite" onScroll={e => { const el = e.currentTarget; pinned.current = chatStaysAtNewest(el.scrollTop, el.clientHeight, el.scrollHeight); }}>
      {!userId ? <Button className="gothic-button" onClick={onSignIn}>Sign in to chat</Button>
        : query.isPending ? <p>Listening to the realm…</p>
        : query.error ? <p role="alert">Chat could not be loaded.</p>
        : query.data?.length ? query.data.map(m => <p key={m.id}><strong>{m.character_name}</strong><time>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time><span>{m.body}</span></p>)
        : <p>The realm is quiet.</p>}
    </div>
    {userId && <form onSubmit={e => { e.preventDefault(); void submit(); }}><input aria-label="World chat message" placeholder="Speak to the realm…" maxLength={300} value={body} onChange={e => setBody(e.target.value)} /><Button className="gothic-button" size="icon" type="submit" aria-label="Send message" disabled={busy || !body.trim()}><Send /></Button></form>}
    {error && <p role="alert" className="chat-error">{error}</p>}
  </div>;
}
