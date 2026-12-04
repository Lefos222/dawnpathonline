import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Clock, Flame, History, Search, Shield, Sparkles, Swords, TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import { Currency } from './currency';
import { Button } from '@/components/ui/button';
import { arenaHistory, arenaOpponents } from '@/lib/game.functions';
import { characterPortrait } from '@/lib/game-assets';
import { ListPagination } from './list-pagination';
import { arenaRecord, combatStats, honorTier, honorTierProgress, nextHonorTier } from '@/lib/combat-stats';
import type { Character } from '@/lib/game-rules';

export function ArenaPanel({ character, busy, act, now }: { character: Character | null; busy: boolean; act: (action: 'arena', payload: Record<string, string | number | boolean>) => void; now: number }) {
  const [page, setPage] = useState(0);
  const [historyPage, setHistoryPage] = useState(0);
  const [input, setInput] = useState(''); const [search, setSearch] = useState(''); const [bypass, setBypass] = useState(false);
  const read = useServerFn(arenaOpponents); const historyRead = useServerFn(arenaHistory);
  const query = useQuery({ queryKey: ['arena-opponents', character?.id, search, character?.arena_ready_at], queryFn: () => read({ data: { search } }), enabled: !!character });
  const history = useQuery({ queryKey: ['arena-history', character?.id, character?.honor], queryFn: () => historyRead(), enabled: !!character, refetchInterval: 20000 });
  const remaining = character?.arena_ready_at ? Math.max(0, Math.ceil((Date.parse(character.arena_ready_at) - now) / 1000)) : 0;
  const stats = combatStats(character);
  const tier = honorTier(character?.honor ?? 0);
  const nextTier = nextHonorTier(character?.honor ?? 0);
  const tierProgress = Math.round(honorTierProgress(character?.honor ?? 0) * 100);
  const record = arenaRecord(history.data ?? []);
  const played = record.wins + record.losses;
  const winRate = played > 0 ? Math.round((record.wins / played) * 100) : 0;
  const historyEntries = history.data ?? [];
  const historyPages = Math.max(1, Math.ceil(historyEntries.length / 4));
  const visibleHistory = historyEntries.slice(historyPage * 4, historyPage * 4 + 4);
  return <section className="arena-screen">
    <div className="arena-heading"><div><span className="character-overline">Blood Arena</span><h2>Challengers</h2></div><span className="arena-honor"><Trophy />{character?.honor ?? 0} Honor</span></div>

    <div className="arena-record">
      <div className="arena-tier"><span className="honor-tier">{tier.name}</span><strong>{character?.honor ?? 0}</strong><small>{nextTier ? `${Math.max(0, nextTier.min - (character?.honor ?? 0))} Honor to ${nextTier.name}` : 'Highest tier reached'}</small><div className="honor-meter"><span style={{ width: `${tierProgress}%` }} /></div></div>
      <div className="arena-stats"><div><strong>{record.wins}</strong><span>Wins</span></div><div><strong>{record.losses}</strong><span>Losses</span></div><div><strong>{winRate}%</strong><span>Win rate</span></div><div><strong>{stats.rating.toLocaleString()}</strong><span>Your rating</span></div></div>
    </div>

    <form className="arena-search" onSubmit={e => { e.preventDefault(); setSearch(input); setPage(0); }}><input aria-label="Search player name" placeholder="Find a rival…" maxLength={16} value={input} onChange={e => setInput(e.target.value)} /><Button variant="outline" size="icon" aria-label="Search opponents" type="submit"><Search /></Button></form>
    {remaining > 0 && <div className="arena-cooldown"><Clock /><span>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span><label><input type="checkbox" checked={bypass} onChange={e => setBypass(e.target.checked)} />Bypass <Currency kind="petals" amount={1} /></label></div>}
    {!character ? <p>Enter with your character to meet the challengers.</p> : query.isPending ? <p className="arena-loading">Calling the challengers…</p> : query.error ? <p role="alert">The challenger list could not be loaded.</p> : query.data?.length ? <div className="arena-opponents">{query.data.slice(page * 2, page * 2 + 2).map(o => {
      const share = Math.max(8, Math.min(92, Math.round((o.rating / Math.max(1, o.rating + stats.rating)) * 100)));
      return <article className="arena-opponent" key={o.id}>
        <div className="opponent-portrait"><img src={characterPortrait(o.class, o.gender)} alt={`${o.gender} ${o.class}`} /><div className="portrait-ornament" /></div>
        <h3>{o.name}</h3><p>{o.race} · {o.class}</p>
        <div className="opponent-numbers"><span>Level {o.level}</span><span><Trophy />{o.honor}</span></div>
        <div className="opponent-rating"><div className="rating-bar"><span style={{ width: `${share}%` }} /><i style={{ width: `${100 - share}%` }} /></div><small>Their {o.rating.toLocaleString()} · Your {stats.rating.toLocaleString()}</small></div>
        <Button className="gothic-button" disabled={busy || !o.challengeable || remaining > 0 && !bypass || !!character.activity} onClick={() => act('arena', { opponent: o.id, request: crypto.randomUUID(), bypass })}><Swords />{o.challengeable ? 'Challenge' : 'Fought today'}</Button>
      </article>;
    })}</div> : <p>No challengers match this name.</p>}
    {query.data && <ListPagination page={page} pages={Math.ceil(query.data.length / 2)} onPage={setPage} label="opponents" />}

    <div className="arena-lower">
      <div className="arena-history">
        <div className="sheet-subhead"><History /><h3>Battle history</h3><small>{played} duels recorded</small></div>
        {history.isPending ? <p className="arena-loading">Reading the ledger…</p> : history.error ? <p role="alert">The duel ledger could not be read.</p> : visibleHistory.length ? <>
          <ul>{visibleHistory.map(entry => <li key={entry.id} className={entry.victory ? 'is-win' : 'is-loss'}>
            {entry.victory ? <TrendingUp /> : <TrendingDown />}
            <div><strong>{entry.opponent?.name ?? 'A rival'}</strong><small>{entry.opponent?.class ?? 'Unknown bloodline'} · {new Date(entry.createdAt).toLocaleDateString()}</small></div>
            <span className="history-honor">{entry.honor > 0 ? '+' : ''}{entry.honor}</span>
            {entry.gold > 0 && <Currency amount={entry.gold} />}
            <em>{entry.victory ? 'Victory' : 'Defeat'}</em>
          </li>)}</ul>
          <ListPagination page={historyPage} pages={historyPages} onPage={setHistoryPage} label="history" />
        </> : <p className="arena-empty">No duels yet. Your first victory will be written here.</p>}
      </div>
      <div className="arena-rules">
        <div className="sheet-subhead"><Shield /><h3>Arena law</h3></div>
        <ul>
          <li><Swords />Victory grants <strong>+20 Honor</strong> and <strong>25 × level Gold</strong>.</li>
          <li><TrendingDown />Defeat costs <strong>10 Honor</strong>.</li>
          <li><Clock />A duel sets a <strong>ten-minute</strong> cooldown; one Red Petal bypasses it.</li>
          <li><Shield />Each rival may be challenged <strong>once per day</strong>.</li>
          <li><Sparkles />Duels use your real attributes, equipment and bloodline arts.</li>
          <li><Flame />Honor never falls below zero and is settled by the server.</li>
        </ul>
      </div>
    </div>
  </section>;
}
