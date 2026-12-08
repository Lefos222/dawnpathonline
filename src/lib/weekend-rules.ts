/**
 * The weekend event. From Saturday 00:00 to Monday 00:00 UTC the realm pays 15% more
 * Gold and XP and Hearts drop from every won fight. The database reward functions
 * (`dawn_combat`, `dawn_expand` hunts, `dawn_arena`, `dawn_heart_drop`) apply the same
 * numbers, so the previews here never promise more than the game pays.
 */
export const weekendEvent = {
  name: 'Blood Moon Weekend',
  bonusPercent: 15,
  heartChance: 0.65,
  usualHeartChance: 0.45,
} as const;

const dayOf = (now: number) => new Date(now).getUTCDay();

/** Saturday and Sunday in UTC: the event runs from Saturday 00:00 to Monday 00:00. */
export const weekendActive = (now: number) => {
  const day = dayOf(now);
  return day === 0 || day === 6;
};

/** An amount with the weekend bonus, rounded down so the game never promises a coin it cannot pay. */
export const weekendAmount = (amount: number, now: number) => (weekendActive(now) ? Math.floor((amount * (100 + weekendEvent.bonusPercent)) / 100) : amount);
export const weekendGold = weekendAmount;
export const weekendXp = weekendAmount;

/** Chance that a won mission, hunt or duel also drops 1-3 Hearts. */
export const weekendHeartChance = (now: number) => (weekendActive(now) ? weekendEvent.heartChance : weekendEvent.usualHeartChance);

/** Milliseconds until Monday 00:00 UTC, while the event runs. */
export const weekendEndsIn = (now: number) => {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + (dayOf(now) === 6 ? 2 : 1)) - now;
};

/** Milliseconds until the next Saturday 00:00 UTC, while the event is quiet. */
export const weekendStartsIn = (now: number) => {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + ((6 - dayOf(now) + 7) % 7)) - now;
};

/** A short countdown such as `1d 12h`, `3h 30m` or `45m`. */
export const weekendCountdown = (milliseconds: number) => {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes}m` : `${minutes}m`;
};
