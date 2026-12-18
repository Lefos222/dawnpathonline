/** Wheel of Fate rules. The database function `dawn_wheel` rolls with the same table; keep both in step. */
export type WheelPrize = 'gold' | 'wood' | 'xp' | 'petals' | 'stone' | 'blood';
export type WheelSpin = { segment: number; prize: WheelPrize; amount: number; cost: number };
export const wheelDailySpins = 10;
export const wheelSpinPetals = 1;
/** Clockwise from the top spoke. Chances are percentages and add up to 100. */
export const wheelSegments: { prize: WheelPrize; chance: number; amount: (level: number) => number }[] = [
  { prize: 'gold', chance: 24, amount: level => Math.floor(40 * Math.max(1, level) ** 0.6) },
  { prize: 'wood', chance: 16, amount: level => 40 + 10 * level },
  { prize: 'xp', chance: 18, amount: level => 15 * level },
  { prize: 'petals', chance: 6, amount: () => 5 },
  { prize: 'stone', chance: 16, amount: level => 40 + 10 * level },
  { prize: 'gold', chance: 10, amount: level => Math.floor(80 * Math.max(1, level) ** 0.6) },
  { prize: 'gold', chance: 8, amount: level => Math.floor(150 * Math.max(1, level) ** 0.6) },
  { prize: 'petals', chance: 2, amount: () => 25 },
];
export const wheelCost = (spinsToday: number) => (spinsToday === 0 ? 0 : wheelSpinPetals);
export const wheelSpinsLeft = (spinsToday: number) => Math.max(0, wheelDailySpins - spinsToday);
/** The segment a roll from 0 (inclusive) to 100 (exclusive) lands on. */
export const wheelSegmentFor = (roll: number) => {
  let edge = 0;
  for (let i = 0; i < wheelSegments.length; i++) { edge += wheelSegments[i]!.chance; if (roll < edge) return i; }
  return wheelSegments.length - 1;
};
/** Degrees the wheel must turn so the won segment stops under the pointer at the top. */
export const wheelStopAngle = (segment: number, turns = 6) => turns * 360 - (segment * 45 + 22.5);
export const wheelPrizeName: Record<WheelPrize, string> = { gold: 'Gold', wood: 'Wood', xp: 'Experience', petals: 'Red Petals', stone: 'Stone', blood: 'Blood' };
