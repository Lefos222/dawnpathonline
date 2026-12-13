import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Swords, Trophy, Search, Clock } from 'lucide-react';
import { Currency } from './currency';
import { Button } from '@/components/ui/button';
import { arenaOpponents } from '@/lib/game.functions';
import { characterPortrait } from '@/lib/game-assets';
import { ListPagination } from './list-pagination';
import type { Character } from '@/lib/game-rules';
import { classMainAttributeOf, counterReduction } from '@/lib/balance-rules';

export function ArenaPanel({character,busy,act,now}:{character:Character|null;busy:boolean;act:(action:'arena',payload:Record<string,string|number|boolean>)=>void;now:number}){
 const [page,setPage]=useState(0);
 const [input,setInput]=useState('');const [search,setSearch]=useState('');const [bypass,setBypass]=useState(false);
 const read=useServerFn(arenaOpponents);const query=useQuery({queryKey:['arena-opponents',character?.id,search,character?.arena_ready_at],queryFn:()=>read({data:{search}}),enabled:!!character});
 const remaining=character?.arena_ready_at?Math.max(0,Math.ceil((Date.parse(character.arena_ready_at)-now)/1000)):0;
 return <section className="arena-screen"><div className="arena-heading"><h2>Challengers</h2><span><Trophy/>{character?.honor??0} Honor</span></div>
 <form className="arena-search" onSubmit={e=>{e.preventDefault();setSearch(input);setPage(0);}}><input aria-label="Search player name" placeholder="Find a rival…" maxLength={16} value={input} onChange={e=>setInput(e.target.value)}/><Button variant="outline" size="icon" aria-label="Search opponents" type="submit"><Search/></Button></form>
 {remaining>0&&<div className="arena-cooldown"><Clock/><span>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</span><label><input type="checkbox" checked={bypass} onChange={e=>setBypass(e.target.checked)}/>Bypass <Currency kind="petals" amount={1}/></label></div>}
 {!character?<p>Enter with your character to meet the challengers.</p>:query.isPending?<p>Calling the challengers…</p>:query.error?<p role="alert">The challenger list could not be loaded.</p>:query.data?.length?<div className="arena-opponents">{query.data.slice(page*2,page*2+2).map(o=><article className="arena-opponent" key={o.id}><div className="opponent-portrait"><img src={characterPortrait(o.class,o.gender)} alt={`${o.gender} ${o.class}`}/><div className="portrait-ornament"/></div><h3>{o.name}</h3><p>{o.race} · {o.class}</p><div className="opponent-numbers"><span>Level {o.level}</span><span><Trophy/>{o.honor}</span></div><small>Combat rating {o.rating}</small><small className="opponent-path">{classMainAttributeOf(o.class)?.name ?? '—'} path</small>{character && counterReduction(character.class,o.class)>0 && <small className="opponent-counter">You counter them · −{Math.round(counterReduction(character.class,o.class)*100)}% damage</small>}<Button className="gothic-button" disabled={busy||!o.challengeable||remaining>0&&!bypass||!!character.activity} onClick={()=>act('arena',{opponent:o.id,request:crypto.randomUUID(),bypass})}><Swords/>{o.challengeable?'Challenge':'Fought today'}</Button></article>)}</div>:<p>No challengers match this name.</p>}
 {query.data&&<ListPagination page={page} pages={Math.ceil(query.data.length/2)} onPage={setPage} label="opponents"/>}
 </section>;
}