import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { worldMessages, sendWorldMessage } from '@/lib/game.functions';
import { ListPagination } from './list-pagination';

/** Messages shown together on one chat page; older ones are a page back. */
export const CHAT_PAGE_SIZE=5;
export const chatPage=<T,>(all:T[],page:number)=>all.slice(Math.max(0,all.length-(page+1)*CHAT_PAGE_SIZE),all.length-page*CHAT_PAGE_SIZE);

export function WorldChat({userId,onSignIn}:{userId:string|null;onSignIn:()=>void}){
  const [open,setOpen]=useState(false); const [body,setBody]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
  const [page,setPage]=useState(0);
  const read=useServerFn(worldMessages);const send=useServerFn(sendWorldMessage);const qc=useQueryClient();
  const key=['world-chat',userId];
  const query=useQuery({queryKey:key,queryFn:()=>read(),enabled:!!userId&&open});
  useEffect(()=>{
    if(!userId||!open)return;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const channel=supabase.channel(`world-chat-${userId}-${crypto.randomUUID()}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'world_messages'},()=>{
      clearTimeout(timer); timer=setTimeout(()=>void qc.invalidateQueries({queryKey:['world-chat',userId]}),250);
    }).subscribe();
    return()=>{clearTimeout(timer);void supabase.removeChannel(channel);};
  },[userId,open,qc]);
  return <div className={`world-chat ${open?'is-open':''}`}>
    {open?<><header><MessageCircle/><strong>World Chat</strong><Button variant="ghost" size="icon" aria-label="Close world chat" onClick={()=>setOpen(false)}><X/></Button></header>
    <div className="chat-messages" aria-live="polite">{!userId?<Button className="gothic-button" onClick={onSignIn}>Sign in to chat</Button>:query.isPending?<p>Listening to the realm…</p>:query.error?<p role="alert">Chat could not be loaded.</p>:query.data?.length?chatPage(query.data,page).map(m=><p key={m.id}><strong>{m.character_name}</strong><time>{new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</time><span>{m.body}</span></p>):<p>The realm is quiet.</p>}</div>
    {query.data&&query.data.length>CHAT_PAGE_SIZE&&<ListPagination page={page} pages={Math.ceil(query.data.length/CHAT_PAGE_SIZE)} onPage={setPage} label="chat"/>}
    {userId&&<form onSubmit={async e=>{e.preventDefault();if(!body.trim()||busy)return;setBusy(true);setError('');try{await send({data:{body}});setBody('');setPage(0);await query.refetch();}catch(e){setError(e instanceof Error?e.message:'Message could not be sent.');}finally{setBusy(false);}}}><input aria-label="World chat message" placeholder="Speak to the realm…" maxLength={300} value={body} onChange={e=>setBody(e.target.value)}/><Button className="gothic-button" size="icon" type="submit" aria-label="Send message" disabled={busy||!body.trim()}><Send/></Button></form>}{error&&<p role="alert" className="chat-error">{error}</p>}</>:<Button variant="ghost" className="chat-toggle" onClick={()=>setOpen(true)}><MessageCircle/>World Chat</Button>}
  </div>;
}