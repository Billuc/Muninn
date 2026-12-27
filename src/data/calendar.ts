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

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  return { year: nextYear, month: total - nextYear * 12 + 1 };
}

export function monthDelta(
  fromYear: number,
  fromMonth: number,
  toYear: number,
  toMonth: number,
): number {
  return (toYear - fromYear) * 12 + toMonth - fromMonth;
}

export function yearRange(centerYear: number, radius = 10): number[] {
  return Array.from({ length: radius * 2 + 1 }, (_, index) => centerYear - radius + index);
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
  return zonedToInstant({ ...parts, hour: 0, minute: 0, second: 0 }, timeZone);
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

export interface DayOccurrence {
  occurrence: Occurrence;
  /** The occurrence started before this day. */
  continued: boolean;
  /** The occurrence runs past the end of this day. */
  continues: boolean;
}

/** Longest span a single occurrence is spread over, as a guard on bad data. */
const MAX_SPAN_DAYS = 366;

function dayKeyOfInstant(instant: number, timeZone?: string): string {
  return timeZone ? timeZoneDateKey(instant, timeZone) : localDayKey(new Date(instant));
}

/**
 * Occurrences grouped by every day they cover, not only the day they start on,
 * so a three-day event shows on all three days.
 */
export function groupOccurrencesByDay(
  occurrences: Occurrence[],
  timeZone?: string,
): Map<string, DayOccurrence[]> {
  const groups = new Map<string, DayOccurrence[]>();
  for (const occurrence of occurrences) {
    const start = Date.parse(occurrence.start);
    if (Number.isNaN(start)) continue;
    const end = Date.parse(occurrence.end);
    const firstKey = dayKeyOfInstant(start, timeZone);
    // An occurrence ending exactly at midnight does not fill the next day.
    const lastKey =
      Number.isNaN(end) || end <= start ? firstKey : dayKeyOfInstant(end - 1, timeZone);

    let key = firstKey;
    for (let day = 0; day < MAX_SPAN_DAYS; day += 1) {
      const last = key === lastKey;
      const entry: DayOccurrence = { occurrence, continued: day > 0, continues: !last };
      const existing = groups.get(key);
      if (existing) existing.push(entry);
      else groups.set(key, [entry]);
      if (last) break;
      key = shiftDayKey(key, 1);
    }
  }
  for (const day of groups.values()) {
    day.sort(
      (left, right) => Date.parse(left.occurrence.start) - Date.parse(right.occurrence.start),
    );
  }
  return groups;
}
