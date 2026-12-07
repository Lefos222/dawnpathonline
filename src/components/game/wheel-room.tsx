import { useEffect } from 'react';
import { playNpcVoice, stopNpcVoice } from '@/lib/game-audio';
import type { Character, GameResponse } from '@/lib/game-rules';
import { WheelDialog } from './wheel-dialog';

/** Doctor Mortifex's own chamber, reached from the menu; he calls out once as you enter. */
export function WheelRoom({ character, spins, run, onLeave }: { character: Character; spins: number | undefined; run: (action: 'wheel', payload: Record<string, string>) => Promise<GameResponse | undefined>; onLeave: () => void }) {
  useEffect(() => {
    const call = setTimeout(() => playNpcVoice('Doctor Mortifex', 0), 700);
    return () => { clearTimeout(call); stopNpcVoice(); };
  }, []);
  return <WheelDialog character={character} spins={spins} run={run} onClose={onLeave} />;
}
