import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { followReward } from '@/lib/game.functions';
import { instagramReward, type FollowState } from '@/lib/redeem-rules';

type Ask = { action: 'request'; handle: string };

/**
 * The Instagram follow reward. A player follows, sends their Instagram name and the database pays the Gold
 * at once. Every hero of the account can claim it once (three heroes at most); the name is given once per
 * account and belongs to that account only. The follow itself is taken on trust (the owner's choice).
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
    onSuccess: (next: FollowState) => {
      qc.setQueryData(key, next);
      setName('');
      { setNote(next.paid ? `Thank you for following. The Hooded One pays ${next.paid.toLocaleString()} Gold.` : 'Thank you for following.'); void qc.invalidateQueries({ queryKey: ['dawn-character'] }); }
    },
    onError: (error: unknown) => { setNote(error instanceof Error ? error.message : 'That did not work. Try again.'); void qc.invalidateQueries({ queryKey: key }); },
  });
  const state = follow.data;
  const claim = state?.claim ?? null;
  const paid = !!state?.claimed;
  const known = !paid && claim?.status === 'approved';
  function submit(event: FormEvent) { event.preventDefault(); if (name.trim()) send.mutate({ action: 'request', handle: name }); }
  return <div className="hooded-follow-wrap">
    <div className="hooded-follow">
      <p><strong>Follow DawnPath on Instagram</strong><span>{paid ? 'Reward paid to this hero. Thank you for following.' : known ? `@${claim?.handle} already follows us. This hero can claim ${instagramReward.gold.toLocaleString()} Gold too.` : `Follow us, then send your Instagram name for ${instagramReward.gold.toLocaleString()} Gold for each of your heroes`}</span></p>
      {!paid && !known && <a className="hooded-follow-link" href={instagramReward.url} target="_blank" rel="noopener noreferrer">Open Instagram</a>}
      {known && <Button className="gothic-button" type="button" disabled={send.isPending} onClick={() => send.mutate({ action: 'request', handle: '' })}>Claim for this hero</Button>}
      {state && !paid && !known && <form className="hooded-follow-form" onSubmit={submit}>
        <input aria-label="Your Instagram name" value={name} onChange={e => setName(e.target.value)} placeholder="Your Instagram name" maxLength={60} autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <Button className="gothic-button" type="submit" disabled={send.isPending || !name.trim()}>Send</Button>
      </form>}
    </div>
    {note && <p className="hooded-redeem-note" role="status">{note}</p>}
  </div>;
}
