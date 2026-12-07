import { useState } from 'react';
import { Users, Plus, LogOut, ArrowUp, ChevronRight, Swords, Crown, Coins, UserMinus, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { characterPortrait } from '@/lib/game-assets';
import type { Character } from '@/lib/game-rules';
import { covenMaxLevel, covenMinDonation, covenUpgradeCost, type SocialState } from '@/lib/social-types';
import { Currency } from './currency';
import { ListPagination } from './list-pagination';

export type CovenAction = 'guildcreate' | 'guildjoin' | 'guildleave' | 'guildupgrade' | 'guilddonate' | 'guildkick' | 'guildwar';
const restLeft = (until: string | null) => { const ms = until ? new Date(until).getTime() - Date.now() : 0; if (ms <= 0) return ''; const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };

/** The Coven hall: treasury, members and wars. Every number is decided by the server; this only shows it. */
export function CovenPanel({ data, character, busy, run }: { data: SocialState; character: Character; busy: boolean; run: (action: CovenAction, payload: Record<string, string>) => Promise<void> }) {
  const [tab, setTab] = useState<'hall' | 'members' | 'war'>('hall');
  const [name, setName] = useState(''); const [gift, setGift] = useState('');
  const [page, setPage] = useState(0); const [warPage, setWarPage] = useState(0);
  const guild = data.covens.find(g => g.id === data.membership);
  if (!guild) return <section className="social-screen"><div className="section-header"><div><Users /><h2>The Coven Registry</h2></div><Currency amount={character.gold} /></div>
    <form className="guild-create" onSubmit={e => { e.preventDefault(); void run('guildcreate', { name }); }}><input aria-label="Coven name" minLength={3} maxLength={30} required value={name} onChange={e => setName(e.target.value)} placeholder="Name your Coven" /><Button className="gothic-button" type="submit" disabled={busy || name.trim().length < 3 || character.gold < 200}><Plus />Found Coven<Currency amount={200} /></Button></form>
    <div className="guild-list">{data.covens.length ? data.covens.slice(page * 4, page * 4 + 4).map(g => <div key={g.id}><Users /><div><h3>{g.name}</h3><small>Level {g.level} · {g.members} / 30 · {g.glory} Glory</small></div><Button variant="outline" disabled={busy || g.members >= 30} onClick={() => void run('guildjoin', { id: g.id })}>Join<ChevronRight /></Button></div>) : <p>No Covens have been founded yet.</p>}</div>
    <ListPagination page={page} pages={Math.ceil(data.covens.length / 4)} onPage={setPage} label="Covens" />
  </section>;
  const leader = guild.leader_id === character.id;
  const cost = covenUpgradeCost(guild.level);
  const amount = Number(gift);
  const giftOk = Number.isInteger(amount) && amount >= covenMinDonation && amount <= character.gold;
  const rest = restLeft(guild.war_ready_at);
  const rivals = data.covens.filter(g => g.id !== guild.id);
  const pick = (next: typeof tab) => { setTab(next); setPage(0); setWarPage(0); };
  return <section className="social-screen coven-screen"><div className="section-header"><div><Users /><h2>{guild.name}</h2></div><Currency amount={character.gold} /></div>
    <div className="collection-tabs" role="tablist" aria-label="Coven views">
      <Button variant="ghost" role="tab" aria-selected={tab === 'hall'} onClick={() => pick('hall')}><Landmark />Hall</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === 'members'} onClick={() => pick('members')}><Users />Members</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === 'war'} onClick={() => pick('war')}><Swords />War</Button>
    </div>
    {tab === 'hall' && <>
      <dl className="coven-stats">
        <div><dt>Level</dt><dd>{guild.level}</dd></div>
        <div><dt>Members</dt><dd>{guild.members} / 30</dd></div>
        <div><dt>Glory</dt><dd>{guild.glory}</dd></div>
        <div><dt>Wars won / lost</dt><dd>{guild.wins} / {guild.losses}</dd></div>
        <div><dt>Treasury</dt><dd><Currency amount={guild.treasury} /></dd></div>
        <div><dt>Adventure Gold</dt><dd>+{guild.level * 2}%</dd></div>
      </dl>
      <form className="guild-create" onSubmit={e => { e.preventDefault(); if (giftOk) void run('guilddonate', { amount: String(amount) }).then(() => setGift('')); }}>
        <input aria-label="Gold to give to the treasury" inputMode="numeric" pattern="[0-9]*" maxLength={7} placeholder={`Give Gold (at least ${covenMinDonation})`} value={gift} onChange={e => setGift(e.target.value.replace(/\D/g, ''))} />
        <Button className="gothic-button" type="submit" disabled={busy || !giftOk}><Coins />Give to treasury</Button>
      </form>
      <div className="coven-actions">
        {leader && <Button className="gothic-button" disabled={busy || guild.level >= covenMaxLevel || guild.treasury < cost} onClick={() => void run('guildupgrade', {})}><ArrowUp />{guild.level >= covenMaxLevel ? 'Fully upgraded' : <>Upgrade from treasury<Currency amount={cost} /></>}</Button>}
        {(!leader || guild.members === 1) && <Button variant="outline" disabled={busy} onClick={() => void run('guildleave', {})}><LogOut />{leader ? 'Disband Coven' : 'Leave Coven'}</Button>}
      </div>
    </>}
    {tab === 'members' && <>
      <div className="guild-members">{data.members.slice(page * 4, page * 4 + 4).map(m => <div key={m.id}><img src={characterPortrait(m.class, m.gender)} alt={m.class} /><strong>{m.name}{m.id === guild.leader_id && <Crown aria-label="Founder" />}</strong><span>{m.class} · Lv. {m.level} · gave {m.donated.toLocaleString()} Gold</span>{leader && m.id !== character.id && <Button variant="outline" size="icon" aria-label={`Cast out ${m.name}`} disabled={busy} onClick={() => void run('guildkick', { id: m.id })}><UserMinus /></Button>}</div>)}</div>
      <ListPagination page={page} pages={Math.ceil(data.members.length / 4)} onPage={setPage} label="members" />
    </>}
    {tab === 'war' && <>
      <p className="coven-war-note">{leader ? rest ? `Your Coven is recovering. War can be declared again in ${rest}.` : 'Choose a rival. Every member’s level and attributes fight for you; the winner takes Glory and a tenth of the loser’s treasury.' : 'Only your founder can declare war. Grow stronger: every member’s level and attributes count.'}</p>
      <div className="guild-list">{rivals.length ? rivals.slice(page * 2, page * 2 + 2).map(g => <div key={g.id}><Swords /><div><h3>{g.name}</h3><small>Level {g.level} · {g.members} members · {g.glory} Glory</small></div>{leader && <Button className="gothic-button" disabled={busy || !!rest} onClick={() => void run('guildwar', { id: g.id })}>Declare war</Button>}</div>) : <p>No rival Covens exist yet.</p>}</div>
      <ListPagination page={page} pages={Math.ceil(rivals.length / 2)} onPage={setPage} label="rival Covens" />
      <ul className="coven-wars" aria-label="War chronicle">{data.wars.slice(warPage * 2, warPage * 2 + 2).map(w => <li key={w.id} className={w.won ? 'is-won' : 'is-lost'}><strong>{w.won ? 'Victory' : 'Defeat'}</strong><span>{w.attacking ? `You attacked ${w.defender_name}` : `${w.attacker_name} attacked you`} · {(w.attacking ? w.attacker_power : w.defender_power).toLocaleString()} vs {(w.attacking ? w.defender_power : w.attacker_power).toLocaleString()}{w.plunder ? ` · ${w.plunder.toLocaleString()} Gold plundered` : ''}</span></li>)}</ul>
      <ListPagination page={warPage} pages={Math.ceil(data.wars.length / 2)} onPage={setWarPage} label="wars" />
    </>}
  </section>;
}
