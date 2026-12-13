import type { CSSProperties } from 'react';

type Tone = 'fire' | 'candle' | 'forge' | 'violet' | 'green' | 'ghost' | 'moon';
/** x, y, width in percent of the painting, tone, and whether it flickers like flame or breathes slowly */
type Glow = [number, number, number, Tone, 'flicker' | 'pulse'];
/** x, y of the source, how many particles, tone, kind */
type Rise = [number, number, number, Tone, 'ember' | 'smoke' | 'mote'];
type Scene = { glows: Glow[]; rises: Rise[] };

/** Life painted over each room, placed in percent of its picture. Looks only; move these whenever a painting changes. */
const scenes: Record<string, Scene> = {
  innWide: {
    glows: [[8.5, 55, 17, 'fire', 'flicker'], [8.5, 73, 22, 'fire', 'flicker'], [34, 9, 15, 'candle', 'flicker'], [80, 10, 15, 'candle', 'flicker'], [70, 23, 8, 'candle', 'flicker'], [33, 52, 5, 'candle', 'flicker'], [45, 48, 5, 'candle', 'flicker'], [98, 39, 6, 'candle', 'flicker'], [71.5, 44, 5, 'candle', 'flicker'], [1.5, 32, 5, 'candle', 'flicker'], [59, 50, 13, 'ghost', 'pulse'], [51.2, 24, 11, 'moon', 'pulse']],
    rises: [[8.5, 58, 7, 'fire', 'ember'], [59, 46, 3, 'ghost', 'mote'], [50, 70, 5, 'candle', 'mote']],
  },
  innTall: {
    glows: [[7.5, 47, 20, 'fire', 'flicker'], [9, 57, 26, 'fire', 'flicker'], [41, 7, 30, 'candle', 'flicker'], [97, 42, 9, 'candle', 'flicker'], [46.5, 50.5, 7, 'candle', 'flicker'], [45, 46, 7, 'candle', 'flicker'], [63, 45.5, 20, 'ghost', 'pulse'], [62.5, 20.5, 20, 'moon', 'pulse']],
    rises: [[7.5, 48, 6, 'fire', 'ember'], [63, 43, 3, 'ghost', 'mote'], [50, 70, 4, 'candle', 'mote']],
  },
  'The Armory': {
    glows: [[60.5, 56, 17, 'forge', 'flicker'], [62.3, 66, 7, 'forge', 'flicker'], [56.7, 10, 9, 'fire', 'flicker'], [65.2, 11, 7, 'fire', 'flicker'], [95.5, 12, 9, 'fire', 'flicker'], [26, 33, 6, 'fire', 'flicker'], [52.5, 31, 6, 'fire', 'flicker'], [97.5, 66, 8, 'forge', 'flicker'], [4, 71, 6, 'candle', 'flicker'], [78, 21, 5, 'fire', 'pulse']],
    rises: [[60.5, 54, 9, 'forge', 'ember'], [97.5, 64, 3, 'forge', 'ember'], [38, 58, 4, 'ghost', 'smoke']],
  },
  'The Alchemist': {
    glows: [[5, 60, 16, 'green', 'pulse'], [12.9, 8, 6, 'violet', 'flicker'], [14.5, 32, 6, 'violet', 'flicker'], [11.5, 47, 6, 'violet', 'flicker'], [41.4, 40, 6, 'violet', 'flicker'], [66.2, 19, 6, 'violet', 'flicker'], [68.6, 48, 6, 'violet', 'flicker'], [75.6, 43, 6, 'violet', 'flicker'], [98.3, 18, 6, 'violet', 'flicker'], [51.2, 48, 10, 'violet', 'pulse'], [96.5, 63.5, 13, 'violet', 'pulse'], [78.8, 13.5, 13, 'moon', 'pulse'], [27, 23, 5, 'green', 'pulse'], [22, 52, 5, 'green', 'pulse'], [63, 26, 5, 'green', 'pulse'], [61.5, 66, 5, 'green', 'pulse']],
    rises: [[5, 58, 6, 'green', 'smoke'], [51.2, 46, 4, 'violet', 'mote'], [96.5, 60, 5, 'violet', 'mote'], [35, 80, 4, 'violet', 'mote']],
  },
};
export const livingRooms = ['The Armory', 'The Alchemist'];

/** Flickering lights, embers, smoke and drifting motes over a room painting. Nothing here can be pressed. */
export function RoomLife({ scene, className = '' }: { scene: string; className?: string }) {
  const data = scenes[scene];
  if (!data) return null;
  return <div className={`room-life ${className}`} aria-hidden="true">
    {data.glows.map(([x, y, w, tone, mode], i) => <i key={`g${i}`} className={`life-glow tone-${tone} is-${mode}`} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, animationDelay: `${-((i * 0.73) % 4)}s`, animationDuration: mode === 'flicker' ? `${1.7 + (i % 5) * 0.31}s` : `${5 + (i % 4) * 1.3}s` }} />)}
    {data.rises.flatMap(([x, y, count, tone, kind], r) => Array.from({ length: count }, (_, i) => <i key={`r${r}-${i}`} className={`life-rise tone-${tone} is-${kind}`} style={{ left: `${x + ((i * 37) % 9 - 4) * (kind === 'mote' ? 2.2 : 0.7)}%`, top: `${y}%`, '--drift': `${((i * 53) % 11 - 5) * 6}px`, animationDelay: `${-((i * 1.9 + r) % 9)}s`, animationDuration: `${(kind === 'ember' ? 3.2 : kind === 'smoke' ? 8 : 11) + (i % 4) * 0.9}s` } as CSSProperties} />))}
  </div>;
}
