import { useState } from 'react';
import { X, Sparkles, Droplets, Check, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { currencyArt } from '@/lib/polished-assets';
import { castleArt } from '@/lib/castle-assets';
import { boardGift, boardDays, boardClaimed, boardClaimable, boardBroken, boardKindName, type BoardGift, type BoardKind } from '@/lib/board-rules';
import type { Character, GameResponse } from '@/lib/game-rules';

function GiftIcon({ kind }: { kind: BoardKind }) {
  if (kind === 'xp') return <Sparkles aria-label="Experience" />;
  if (kind === 'blood') return <Droplets aria-label="Blood" />;
  return <img src={kind === 'gold' ? currencyArt.gold : kind === 'petals' ? currencyArt.petals : kind === 'wood' ? castleArt.wood : castleArt.stone} alt={boardKindName[kind]} />;
}
const compact = (amount: number) => amount >= 10000 ? `${Math.round(amount / 1000)}k` : String(amount);

/** One gift a day, square by square; the board empties and changes when the month does. The game decides what is paid. */
export function DailyBoard({ character, now, busy, run, onClose }: { character: Character; now: number; busy: boolean; run: (action: 'boardclaim') => Promise<GameResponse | undefined>; onClose: () => void }) {
  const [won, setWon] = useState<BoardGift | null>(null);
  const days = boardDays(now);
  const claimed = boardClaimed(character, now);
  const ready = boardClaimable(character, now);
  const month = new Date(now).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const claim = async () => { const response = await run('boardclaim'); if (response?.result?.board) setWon(response.result.board); };
  return <section className="tavern-dialog daily-board" role="dialog" aria-label="Daily board">
    <header><div><CalendarDays /><h2>Daily board · {month}</h2></div><Button variant="ghost" size="icon" aria-label="Close the daily board" onClick={onClose}><X /></Button></header>
    <div className="board-grid">{Array.from({ length: days }, (_, index) => {
      const gift = boardGift(now, index + 1, character.level);
      const state = gift.day <= claimed ? 'claimed' : gift.day === claimed + 1 ? (ready ? 'next' : 'tomorrow') : 'ahead';
      return <div key={gift.day} className={`board-cell is-${state} ${gift.kind === 'petals' ? 'is-rich' : ''}`} title={`Day ${gift.day}: ${gift.amount} ${boardKindName[gift.kind]}`}>
        <small>{gift.day}</small><GiftIcon kind={gift.kind} /><strong>{compact(gift.amount)}</strong>{state === 'claimed' && <Check className="board-check" aria-label="Claimed" />}
      </div>;
    })}</div>
    <div className="board-foot">
      <p role="status">{won ? <>You received <strong>{won.amount} {boardKindName[won.kind]}</strong>. Come back tomorrow.</> : ready ? `Gift ${claimed + 1} of ${days} is waiting.` : claimed >= days ? 'This month’s board is complete.' : 'Today’s gift is claimed. Come back tomorrow.'}</p>
      <Button className="gothic-button" disabled={busy || !ready} onClick={() => void claim()}>{ready ? `Claim day ${claimed + 1}` : 'Claimed today'}</Button>
    </div>
    <small className="board-note">{boardBroken(character, now) && !won ? 'You missed a day, so the board starts again from day 1. ' : claimed > 0 ? `${claimed} ${claimed === 1 ? 'day' : 'days'} in a row. ` : ''}One gift a day · miss a day and the board restarts from day 1 · a new board every month · days reset at midnight UTC</small>
  </section>;
}
