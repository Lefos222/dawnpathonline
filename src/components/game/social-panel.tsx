import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUp, Award, Check, ChevronRight, Crown, Eye, LogOut, Mail, Plus, Search, Send, ShieldCheck, Trophy, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { socialState } from '@/lib/game.functions';
import { characterPortrait } from '@/lib/game-assets';
import type { Character } from '@/lib/game-rules';
import { Currency } from './currency';
import { ListPagination } from './list-pagination';
import { DeedsPanel } from './deeds-panel';

type Ranking = { id: string; name: string; class: string; gender: string; level: number; honor: number; completed_missions: number };

export function SocialPanel({ location, character, busy, act, onGo, title, onTitle }: { location: string; character: Character; busy: boolean; act: (action: 'guildcreate' | 'guildjoin' | 'guildleave' | 'guildupgrade' | 'mailsend' | 'mailread' | 'maildelete', payload: Record<string, string>) => Promise<void>; onGo: (name: string) => void; title: string; onTitle: (title: string) => void }) {
  const read = useServerFn(socialState); const q = useQuery({ queryKey: ['dawn-social', character.id], queryFn: () => read(), refetchInterval: 30000 });
  const [name, setName] = useState(''); const [recipient, setRecipient] = useState(''); const [body, setBody] = useState(''); const [sent, setSent] = useState(false); const [selected, setSelected] = useState<string | null>(null); const [hallTab, setHallTab] = useState<'rankings' | 'deeds'>('rankings');
  const [page, setPage] = useState(0); const [letterPage, setLetterPage] = useState(0);
  const [guildSearch, setGuildSearch] = useState(''); const [leaveConfirm, setLeaveConfirm] = useState(false); const [profile, setProfile] = useState<Ranking | null>(null);
  const data = q.data; const guild = data?.covens.find(g => g.id === data.membership); const letter = data?.letters.find(l => l.id === selected);
  async function run(action: Parameters<typeof act>[0], payload: Record<string, string>) { await act(action, payload); await q.refetch(); }
  if (q.isPending) return <section className="content-section"><p>Opening the chronicle…</p></section>;
  if (q.error || !data) return <section className="content-section"><p role="alert">The realm could not be reached.</p><Button variant="outline" onClick={() => q.refetch()}>Try again</Button></section>;
  const strength = data.members.reduce((total, member) => total + member.level, 0);
  const filteredCovens = data.covens.filter(coven => coven.name.toLowerCase().includes(guildSearch.trim().toLowerCase()));
  const distinctions = guild ? [
    { id: 'founded', label: 'Founded in blood', detail: 'Your Coven holds a place in the registry.', met: true },
    { id: 'level5', label: 'Blood Pact', detail: 'Reach Coven level 5.', met: guild.level >= 5 },
    { id: 'level10', label: 'Crimson Circle', detail: 'Reach Coven level 10.', met: guild.level >= 10 },
    { id: 'level20', label: 'Eternal Covenant', detail: 'Reach the final Coven level.', met: guild.level >= 20 },
    { id: 'members5', label: 'Full Circle', detail: 'Gather five members.', met: guild.members >= 5 },
    { id: 'members10', label: 'Bloodline Host', detail: 'Gather ten members.', met: guild.members >= 10 },
    { id: 'members20', label: 'Legion of Night', detail: 'Gather twenty members.', met: guild.members >= 20 },
  ] : [];

  if (location === 'The Coven') return <section className="social-screen guild-screen">
    <div className="section-header"><div><Users /><h2>{guild?.name ?? 'The Coven Registry'}</h2></div><Currency amount={character.gold} /></div>
    {guild ? <>
      <div className="guild-summary">
        <div className="guild-summary-main"><strong>Level {guild.level}</strong><span>{guild.members} / 30 members · +{guild.level * 2}% adventure Gold</span><div className="guild-progress"><span style={{ width: `${Math.round((guild.level / 20) * 100)}%` }} /></div><small>{guild.level >= 20 ? 'Fully upgraded' : `Next upgrade · ${(guild.level * 250).toLocaleString()} Gold`}</small></div>
        <div className="guild-strength"><ShieldCheck /><strong>{strength.toLocaleString()}</strong><span>Coven strength</span></div>
        {guild.leader_id === character.id
          ? <Button className="gothic-button" disabled={busy || guild.level >= 20 || character.gold < guild.level * 250} onClick={() => run('guildupgrade', {})}><ArrowUp />Upgrade<Currency amount={guild.level * 250} /></Button>
          : <Button variant="outline" disabled={busy} onClick={() => setLeaveConfirm(true)}><LogOut />Leave Coven</Button>}
      </div>
      {leaveConfirm && <div className="guild-confirm" role="alertdialog" aria-label="Confirm leaving the Coven"><p>Leave {guild.name}? Your membership and the Coven’s Gold bonus end immediately.</p><Button variant="outline" onClick={() => setLeaveConfirm(false)}>Stay</Button><Button className="gothic-button" disabled={busy} onClick={() => { void run('guildleave', {}); setLeaveConfirm(false); }}><LogOut />Leave Coven</Button></div>}
      {guild.leader_id === character.id && <p className="guild-note"><Crown />You are the founder. Only the founder may upgrade the Coven.</p>}
      <div className="guild-layout">
        <div className="sheet-block">
          <div className="sheet-subhead"><Users /><h3>Roster</h3><small>{guild.members} / 30</small></div>
          <div className="guild-members">{data.members.slice(page * 4, page * 4 + 4).map(m => <div key={m.name}><img src={characterPortrait(m.class, m.gender)} alt={m.class} /><strong>{m.name}{guild.leader_id === character.id && m.name === character.name && <Crown className="guild-crown" />}</strong><span>{m.class} · Lv. {m.level}</span></div>)}</div>
          <ListPagination page={page} pages={Math.ceil(data.members.length / 4)} onPage={setPage} label="members" />
        </div>
        <div className="sheet-block">
          <div className="sheet-subhead"><Award /><h3>Coven distinctions</h3><small>Earned by real progress</small></div>
          <ul className="distinction-list">{distinctions.map(item => <li key={item.id} className={item.met ? 'is-met' : ''}>{item.met ? <Check /> : <span className="distinction-dot" />}<div><strong>{item.label}</strong><small>{item.detail}</small></div></li>)}</ul>
        </div>
      </div>
      <div className="sheet-block">
        <div className="sheet-subhead"><Trophy /><h3>Coven rankings</h3><small>By level, then age</small></div>
        <ol className="coven-rankings">{data.covens.slice(0, 6).map((coven, index) => <li key={coven.id} className={coven.id === guild.id ? 'is-player' : ''}><span className="coven-rank">#{index + 1}</span><strong>{coven.name}</strong><span>Level {coven.level}</span><small>{coven.members} / 30</small></li>)}</ol>
      </div>
    </> : <>
      <div className="guild-intro"><ShieldCheck /><div><h3>Found a Coven</h3><p>Gather under one banner. Every Coven level adds 2% adventure Gold for its members.</p></div></div>
      <form className="guild-create" onSubmit={e => { e.preventDefault(); void run('guildcreate', { name }); }}>
        <input aria-label="Coven name" minLength={3} maxLength={30} required value={name} onChange={e => setName(e.target.value)} placeholder="Name your Coven" />
        <small>{name.trim().length} / 30 · 200 Gold to found</small>
        <Button className="gothic-button" type="submit" disabled={busy || name.trim().length < 3 || character.gold < 200}><Plus />Found Coven<Currency amount={200} /></Button>
      </form>
      <div className="guild-search"><Search /><input aria-label="Search Covens" placeholder="Search the registry…" maxLength={30} value={guildSearch} onChange={e => { setGuildSearch(e.target.value); setPage(0); }} /></div>
      <div className="guild-list">{filteredCovens.length ? filteredCovens.slice(page * 4, page * 4 + 4).map(coven => <div key={coven.id}><Users /><div><h3>{coven.name}</h3><small>Level {coven.level} · {coven.members} / 30 members</small></div><Button variant="outline" disabled={busy || coven.members >= 30} onClick={() => run('guildjoin', { id: coven.id })}>Join<ChevronRight /></Button></div>) : <p className="guild-empty">No Coven matches that name. Found one, or clear the search.</p>}</div>
      <ListPagination page={page} pages={Math.ceil(filteredCovens.length / 4)} onPage={setPage} label="Covens" />
    </>}
  </section>;

  if (location === 'Mail') return <section className="social-screen mail-screen"><div className="section-header"><div><Mail /><h2>Raven Post</h2></div></div><div className="collection-tabs"><Button variant="ghost" aria-pressed={!sent} onClick={() => { setSent(false); setSelected(null); setPage(0); }}>Inbox ({data.letters.filter(l => !l.sent).length})</Button><Button variant="ghost" aria-pressed={sent} onClick={() => { setSent(true); setSelected(null); setPage(0); }}>Sent</Button></div><div className="mail-layout"><div className="letter-list">{data.letters.filter(l => l.sent === sent).slice(page * 3, page * 3 + 3).map(l => <Button variant="ghost" key={l.id} className={selected === l.id ? 'selected' : ''} onClick={() => { setSelected(l.id); setLetterPage(0); if (!l.sent && !l.read_at) void run('mailread', { id: l.id }); }}><Mail /><span><strong>{sent ? l.recipient : l.sender}</strong><small>{l.body.slice(0, 55)}</small></span>{l.read_at && <Check />}</Button>)}{!data.letters.some(l => l.sent === sent) && <p>{sent ? 'No letters sent.' : 'Your inbox is quiet.'}</p>}<ListPagination page={page} pages={Math.ceil(data.letters.filter(l => l.sent === sent).length / 3)} onPage={setPage} label="letters" /></div><div>{letter ? <article className="letter-detail"><h3>{letter.sender} → {letter.recipient}</h3><p>{letter.body.slice(letterPage * 240, letterPage * 240 + 240)}</p><ListPagination page={letterPage} pages={Math.ceil(letter.body.length / 240)} onPage={setLetterPage} label="letter text" /><small>{new Date(letter.created_at).toLocaleString()}</small><Button variant="outline" onClick={() => { setRecipient(letter.sent ? letter.recipient : letter.sender); setSelected(null); }}>Write reply<Send /></Button></article> : <form className="letter-compose" onSubmit={e => { e.preventDefault(); void run('mailsend', { recipient, body }).then(() => setBody('')); }}><input aria-label="Letter recipient" placeholder="Player name" minLength={3} maxLength={16} required value={recipient} onChange={e => setRecipient(e.target.value)} /><textarea aria-label="Letter message" placeholder="Your letter…" required maxLength={1000} value={body} onChange={e => setBody(e.target.value)} /><small>{body.length} / 1000</small><Button className="gothic-button" disabled={busy || !body.trim() || !recipient.trim()} type="submit"><Send />Send raven</Button></form>}</div></div></section>;

  return <section className="social-screen"><div className="section-header"><div><Trophy /><h2>Hall of Blood</h2></div><Button variant="outline" onClick={() => onGo('Blood Arena')}><Trophy />Enter Arena</Button></div><div className="collection-tabs" role="tablist" aria-label="Hall of Blood views"><Button variant="ghost" role="tab" aria-selected={hallTab === 'rankings'} onClick={() => setHallTab('rankings')}><Trophy />Rankings</Button><Button variant="ghost" role="tab" aria-selected={hallTab === 'deeds'} onClick={() => setHallTab('deeds')}><Award />Deeds</Button></div>{hallTab === 'deeds' ? <DeedsPanel character={character} wornTitle={title} onWearTitle={onTitle} /> : <><div className="ranking-table"><div className="ranking-columns"><span>Rank / Champion</span><span>Level</span><span>Honor</span><span>Adventures</span></div>{data.rankings.slice(page * 5, page * 5 + 5).map((r, i) => <div className={`ranking-row ${r.id === character.id ? 'is-player' : ''}`} key={r.id}><div><strong>#{page * 5 + i + 1}</strong><img src={characterPortrait(r.class, r.gender)} alt={r.class} /><span>{r.name}<small>{r.class}</small></span><Button variant="ghost" size="icon" aria-label={`Inspect ${r.name}`} onClick={() => setProfile(r)}><Eye /></Button></div><span>{r.level}</span><span>{r.honor}</span><span>{r.completed_missions}</span></div>)}</div><ListPagination page={page} pages={Math.ceil(data.rankings.length / 5)} onPage={setPage} label="rankings" /></>}
    {profile && <div className="profile-modal" role="dialog" aria-label={`${profile.name} profile`}>
      <Button variant="ghost" size="icon" className="profile-close" aria-label="Close profile" onClick={() => setProfile(null)}><X /></Button>
      <div className="profile-portrait"><img src={characterPortrait(profile.class, profile.gender)} alt={`${profile.gender} ${profile.class}`} /><div className="portrait-ornament" /></div>
      <span className="character-overline">{profile.gender} · {profile.class}</span>
      <h3>{profile.name}</h3>
      <div className="profile-numbers"><div><strong>{profile.level}</strong><span>Level</span></div><div><strong>{profile.honor}</strong><span>Honor</span></div><div><strong>{profile.completed_missions}</strong><span>Adventures</span></div></div>
      <Button variant="outline" onClick={() => { setProfile(null); onGo('Blood Arena'); }}><Trophy />Find them in the Arena</Button>
    </div>}
  </section>;
}
