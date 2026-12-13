import { timeZoneDateKey, zonedToInstant, type Occurrence } from "./recurrence";

/**
 * Calendar grid math. Days are keyed by `YYYY-MM-DD` and weeks start on Monday.
 * Grouping uses the viewer's zone unless a zone is given.
 */

const DAY_MS = 86_400_000;
const WEEK_LENGTH = 7;
const MONTH_CELLS = 42;

export interface DayKey {
  year: number;
  /** 1-12 */
  month: number;
  /** 1-31 */
  day: number;
}

export interface CalendarDay {
  key: string;
  dayOfMonth: number;
  /** False for the leading and trailing days borrowed from the adjacent months. */
  inMonth: boolean;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

export function dayKeyOf(year: number, month: number, day: number): string {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export function parseDayKey(key: string): DayKey {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) throw new Error(`Invalid day key: ${key}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** `YYYY-MM-DD` of a local `Date`. */
export function localDayKey(date: Date): string {
  return dayKeyOf(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function shiftDayKey(key: string, days: number): string {
  const { year, month, day } = parseDayKey(key);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * DAY_MS);
  return dayKeyOf(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  return { year: nextYear, month: total - nextYear * 12 + 1 };
}

/** Monday-based index of the weekday of a day key, 0 for Monday. */
function weekdayIndex(key: string): number {
  const { year, month, day } = parseDayKey(key);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % WEEK_LENGTH;
}

/** First instant of a day, in `timeZone` or on the viewer's wall clock. */
export function dayStart(key: string, timeZone?: string): number {
  const parts = parseDayKey(key);
  if (!timeZone) return new Date(parts.year, parts.month - 1, parts.day).getTime();
  return zonedToInstant(
    { ...parts, hour: 0, minute: 0, second: 0 },
    timeZone,
  );
}

/**
 * Six weeks of days covering `month`, starting on the Monday on or before the
 * first of the month.
 */
export function monthGrid(year: number, month: number): CalendarDay[] {
  const first = dayKeyOf(year, month, 1);
  const start = shiftDayKey(first, -weekdayIndex(first));
  return Array.from({ length: MONTH_CELLS }, (_, index) => {
    const key = shiftDayKey(start, index);
    const parts = parseDayKey(key);
    return { key, dayOfMonth: parts.day, inMonth: parts.year === year && parts.month === month };
  });
}

/** The Monday-to-Sunday week containing `key`. */
export function weekGrid(key: string): CalendarDay[] {
  const start = shiftDayKey(key, -weekdayIndex(key));
  return Array.from({ length: WEEK_LENGTH }, (_, index) => {
    const dayKey = shiftDayKey(start, index);
    return { key: dayKey, dayOfMonth: parseDayKey(dayKey).day, inMonth: true };
  });
}

/** Occurrences grouped by the day they start on. */
export function groupOccurrencesByDay(
  occurrences: Occurrence[],
  timeZone?: string,
): Map<string, Occurrence[]> {
  const groups = new Map<string, Occurrence[]>();
  for (const occurrence of occurrences) {
    const start = Date.parse(occurrence.start);
    if (Number.isNaN(start)) continue;
    const key = timeZone
      ? timeZoneDateKey(start, timeZone)
      : localDayKey(new Date(start));
    const day = groups.get(key);
    if (day) day.push(occurrence);
    else groups.set(key, [occurrence]);
  }
  for (const day of groups.values()) {
    day.sort((left, right) => Date.parse(left.start) - Date.parse(right.start));
  }
  return groups;
}

