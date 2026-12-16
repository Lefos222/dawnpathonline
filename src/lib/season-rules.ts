/**
 * Seasons last four months (January–April, May–August, September–December, UTC).
 * Season 1 is September–December 2026. `dawn_season_number` and `dawn_season_start`
 * in the database hold the same arithmetic and crown the Titan; this only previews.
 */
export const seasonMonths = 4;
export const seasonNumber = (at: Date) => (at.getUTCFullYear() - 2026) * 3 + Math.floor(at.getUTCMonth() / seasonMonths) - 1;
export const seasonStart = (season: number) => new Date(Date.UTC(2026 + Math.floor((season + 1) / 3), ((season + 1) % 3) * seasonMonths, 1));
export const seasonEnd = (season: number) => seasonStart(season + 1);
/** Whole days left before the season closes and its Titan is crowned. */
export const seasonDaysLeft = (season: number, at: Date) => Math.max(0, Math.ceil((seasonEnd(season).getTime() - at.getTime()) / 86400000));
