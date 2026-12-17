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

/** VIP packs on the stall. Display only, like every other ware here: no perk is active and nothing can be bought until payments are verified. */
export type VipPack = { name: string; days: number; euros: number; perks: string[] };
export const vipPacks: VipPack[] = [
  { name: 'VIP Special Pack', days: 28, euros: 8.99, perks: ['Free extra Blood refills at the Inn every day, with no Petal cost', '2 free steeds of your choice, 14 days each, enough for all 28 days on the fastest steed'] },
  { name: 'VIP Premium', days: 14, euros: 9.99, perks: ['3 free spins on the Wheel of Fate every day', 'Up to 3 free new shipments a day in both the Weapon Shop and the Magic Shop'] },
  { name: 'VIP Petal Collector', days: 14, euros: 2.99, perks: ['50 Red Petals at once', '5 Red Petals a day delivered to your mailbox'] },
  { name: 'VIP Petal Farmer', days: 28, euros: 24.99, perks: ['500 Red Petals at once', '10 Red Petals a day delivered to your mailbox'] },
];
/** Every Petal a pack hands over across its whole run; zero for packs that give none. */
export const vipPetals = (pack: VipPack) => { const upfront = /^(\d+) Red Petals at once/.exec(pack.perks[0] ?? ''); const daily = /^(\d+) Red Petals a day/.exec(pack.perks[1] ?? ''); return upfront && daily ? Number(upfront[1]) + Number(daily[1]) * pack.days : 0; };
