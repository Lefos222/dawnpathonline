import { useEffect } from 'react';
import { playNpcVoice, stopNpcVoice } from '@/lib/game-audio';
import { scheduleNpcVoices } from '@/lib/npc-voice-schedule';
import type { Character, GameResponse } from '@/lib/game-rules';
import { WheelDialog } from './wheel-dialog';

/** Doctor Mortifex's own chamber, reached from the menu; he calls out at most once every ten minutes. */
export function WheelRoom({ character, spins, run, onLeave }: { character: Character; spins: number | undefined; run: (action: 'wheel', payload: Record<string, string>) => Promise<GameResponse | undefined>; onLeave: () => void }) {
  useEffect(() => {
    const cancel = scheduleNpcVoices('Wheel of Fate', npc => { if (document.visibilityState === 'visible') playNpcVoice(npc); });
    return () => { cancel(); stopNpcVoice(); };
  }, []);
  return <WheelDialog character={character} spins={spins} run={run} onClose={onLeave} />;
}
