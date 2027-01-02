/** Bishkek is UTC+6 all year, with no daylight saving; weeks and days of the league and reminders follow it. */
export const BISHKEK_OFFSET_MS = 6 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** The Bishkek calendar day of a moment, as a day number since 1970-01-01. */
export const bishkekDay = (time: number) => Math.floor((time + BISHKEK_OFFSET_MS) / DAY_MS);
