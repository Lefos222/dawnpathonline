/**
 * The winter festival dresses the game for Christmas. Its first season runs from 13 December 2026
 * to 17 January 2027; after that it returns every year from 23 December to 23 January.
 * Days are counted in Greek time, like the daily Blood reset. It changes looks only, never rewards.
 */
const athensDay = (now: number) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now));
  const read = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
  return { year: read('year'), month: read('month'), day: read('day') };
};
export const yuleActive = (now: number) => {
  const { year, month, day } = athensDay(now);
  const key = year * 10000 + month * 100 + day;
  if (key <= 20270123) return key >= 20261213 && key <= 20270117;
  return (month === 12 && day >= 23) || (month === 1 && day <= 23);
};
