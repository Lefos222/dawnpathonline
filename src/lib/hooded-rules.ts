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
/** The three wares on the stall. Petals and Gold follow the Hearts ladder at the same euro steps; Gold also grows with the buyer's level like every other Gold amount. */
export type HoodedWare = 'hearts' | 'petals' | 'gold';
export const hoodedWares: { ware: HoodedWare; label: string; title: string; blurb: string; noun: string }[] = [
  { ware: 'hearts', label: 'Hearts', title: 'Hearts for the desperate', blurb: 'Hearts let you finish a quest without waiting.', noun: 'Hearts' },
  { ware: 'petals', label: 'Red Petals', title: 'Petals from a dead garden', blurb: 'Red Petals pay for wheel spins and rushed building.', noun: 'Petals' },
  { ware: 'gold', label: 'Gold', title: 'Gold with no questions asked', blurb: 'Gold for training and gear, weighed for your level.', noun: 'Gold' },
];
const containers = ['Pinch', 'Handful', 'Pouch', 'Jar', 'Casket', 'Coffer', 'Reliquary', 'Hoard'];
/** What one pack holds: Petals are twice the Hearts, Gold twenty times the Hearts grown by level^0.6. */
export const hoodedAmount = (ware: HoodedWare, pack: HeartPack, level: number) =>
  ware === 'hearts' ? pack.hearts : ware === 'petals' ? pack.hearts * 2 : Math.floor(pack.hearts * 20 * Math.max(1, level) ** 0.6);
export const hoodedPackName = (ware: HoodedWare, index: number) => `${index === heartPacks.length - 1 ? 'The Hooded One’s' : index === 0 ? 'A' : 'A'} ${containers[index] ?? 'Pouch'}${index === heartPacks.length - 1 ? '' : ` of ${hoodedWares.find(w => w.ware === ware)?.noun ?? 'Hearts'}`}`;
