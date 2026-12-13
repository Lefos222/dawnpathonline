import { useCallback, useState } from 'react';
import { AstrionIntro } from '@/astrion/Intro';
import { DawnGame } from './dawn-game';
import { YuleOverlay } from './yule-overlay';

/** The studio intro plays on every opening, then the game mounts. */
export function GameEntry() {
  const [intro, setIntro] = useState(true);
  const done = useCallback(() => setIntro(false), []);
  return intro ? <AstrionIntro onDone={done} /> : <><DawnGame /><YuleOverlay /></>;
}
