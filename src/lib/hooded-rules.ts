/**
 * The Hooded One's price list for Hearts. Display only: nothing here can be bought
 * until secure payment verification exists, so no action or server call reads it.
 * Bigger pouches give more Hearts per euro, like a mushroom dealer's ladder.
 */
export type HeartPack = { name: string; hearts: number; euros: number };
export const heartPacks: HeartPack[] = [
  { name: 'A Pinch of Hearts', hearts: 50, euros: 10 },
  { name: 'A Handful of Hearts', hearts: 150, euros: 25 },
  { name: 'A Pouch of Hearts', hearts: 250, euros: 40 },
  { name: 'A Jar of Hearts', hearts: 400, euros: 60 },
  { name: 'A Casket of Hearts', hearts: 700, euros: 100 },
  { name: 'A Coffer of Hearts', hearts: 1100, euros: 150 },
  { name: 'A Reliquary of Hearts', hearts: 1550, euros: 200 },
  { name: 'The Hooded One’s Hoard', hearts: 2500, euros: 300 },
];
/** Extra Hearts compared with buying the smallest pouch over and over, as a whole percentage. */
export const heartPackBonus = (pack: HeartPack) => Math.round((pack.hearts / pack.euros / (heartPacks[0]!.hearts / heartPacks[0]!.euros) - 1) * 100);
export const hoodedArt = 'hooded';
