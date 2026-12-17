import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { followReward } from '@/lib/game.functions';
import { instagramReward, type FollowState } from '@/lib/redeem-rules';

type Ask = { action: 'request'; handle: string } | { action: 'approve' | 'reject'; account: string };

/**
 * The Instagram follow reward. A player follows, sends their Instagram name and the database pays the Gold
 * at once, once per account and once per Instagram name. The follow itself is taken on trust (the owner's choice).
 */
export function InstagramFollow({ characterId }: { characterId: string }) {
  const call = useServerFn(followReward);
  const qc = useQueryClient();
  const key = ['dawn-follow', characterId];
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const follow = useQuery({ queryKey: key, queryFn: () => call({ data: { action: 'state' } }) });
  const send = useMutation({
    mutationFn: (ask: Ask) => call({ data: ask }),
    onMutate: () => setNote(''),
    onSuccess: (next: FollowState, ask) => {
      qc.setQueryData(key, next);
      if (ask.action === 'request') { setName(''); setNote(next.paid ? `Thank you for following. The Hooded One pays ${next.paid.toLocaleString()} Gold.` : 'Thank you for following.'); void qc.invalidateQueries({ queryKey: ['dawn-character'] }); }
      if (ask.action === 'approve') { setNote(next.paid ? `Approved. ${next.paid.toLocaleString()} Gold was paid.` : 'Approved. This account had already been paid.'); void qc.invalidateQueries({ queryKey: ['dawn-character'] }); }
      if (ask.action === 'reject') setNote('Refused. The player can send a name again.');
    },
    onError: (error: unknown) => { setNote(error instanceof Error ? error.message : 'That did not work. Try again.'); void qc.invalidateQueries({ queryKey: key }); },
  });
  const state = follow.data;
  const claim = state?.claim ?? null;
  const paid = !!state && (state.claimed || claim?.status === 'approved');
  const waiting = !paid && claim?.status === 'pending';
  function submit(event: FormEvent) { event.preventDefault(); if (name.trim()) send.mutate({ action: 'request', handle: name }); }
  return <div className="hooded-follow-wrap">
    <div className="hooded-follow">
      <p><strong>Follow DawnPath on Instagram</strong><span>{paid ? 'Reward paid. Thank you for following.' : waiting ? `@${claim?.handle} is waiting to be checked. The Gold arrives once your follow is confirmed.` : claim?.status === 'rejected' ? `We could not find @${claim.handle} among our followers. Follow, then send your name again.` : `Follow us, then send your Instagram name for ${instagramReward.gold.toLocaleString()} Gold, once per account`}</span></p>
      {!paid && <a className="hooded-follow-link" href={instagramReward.url} target="_blank" rel="noopener noreferrer">Open Instagram</a>}
      {state && !paid && !waiting && <form className="hooded-follow-form" onSubmit={submit}>
        <input aria-label="Your Instagram name" value={name} onChange={e => setName(e.target.value)} placeholder="Your Instagram name" maxLength={60} autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <Button className="gothic-button" type="submit" disabled={send.isPending || !name.trim()}>Send</Button>
      </form>}
    </div>
    {state?.admin && state.requests.length > 0 && <div className="hooded-requests" aria-label="Instagram follow requests">
      <strong>Follow requests waiting: {state.requests.length}</strong>
      {state.requests.length > 0 && <ul>{state.requests.map(request => <li key={request.account}>
        <a href={`https://www.instagram.com/${request.handle}`} target="_blank" rel="noopener noreferrer">@{request.handle}</a>
        <span>{request.hero ?? 'No hero'}</span>
        <Button className="gothic-button" type="button" disabled={send.isPending} aria-label={`Approve ${request.handle}`} onClick={() => send.mutate({ action: 'approve', account: request.account })}>Approve</Button>
        <Button variant="ghost" type="button" disabled={send.isPending} aria-label={`Refuse ${request.handle}`} onClick={() => send.mutate({ action: 'reject', account: request.account })}>Refuse</Button>
      </li>)}</ul>}
    </div>}
    {note && <p className="hooded-redeem-note" role="status">{note}</p>}
  </div>;
}
