import { dateKeyOf, isTimeZone, zonedParts, zonedToInstant } from "./recurrence";
import type { ZonedParts } from "./recurrence";

export interface EventTimingDraft {
  date: string;
  time: string;
  endDate: string;
  endTime: string;
  timeZone: string;
}

export interface EventTimingInstants {
  startsAt: number;
  endsAt: number;
  durationMinutes: number;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function timeOf(parts: ZonedParts): string {
  return `${pad(parts.hour)}:${pad(parts.minute)}`;
}

function partsOf(date: string, time: string): ZonedParts | null {
  if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(time)) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || hour > 23 || minute > 59) {
    return null;
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;
  return { year, month, day, hour, minute, second: 0 };
}

function instantOf(date: string, time: string, timeZone: string): number {
  const parts = partsOf(date, time);
  return parts && isTimeZone(timeZone) ? zonedToInstant(parts, timeZone) : Number.NaN;
}

export function eventTimingOf(
  startsAt: number,
  durationMinutes: number,
  timeZone: string,
): Pick<EventTimingDraft, "date" | "time" | "endDate" | "endTime"> {
  const start = Number.isNaN(startsAt) ? Date.now() : startsAt;
  const duration = Number.isFinite(durationMinutes) ? Math.max(0, durationMinutes) : 0;
  const startParts = zonedParts(start, timeZone);
  const endParts = zonedParts(start + duration * 60_000, timeZone);
  return {
    date: dateKeyOf(startParts),
    time: timeOf(startParts),
    endDate: dateKeyOf(endParts),
    endTime: timeOf(endParts),
  };
}

export function eventTimingInstants(draft: EventTimingDraft): EventTimingInstants {
  const timeZone = draft.timeZone.trim();
  const startsAt = instantOf(draft.date, draft.time, timeZone);
  const endsAt = instantOf(draft.endDate, draft.endTime, timeZone);
  return {
    startsAt,
    endsAt,
    durationMinutes: Math.max(0, Math.floor((endsAt - startsAt) / 60_000)),
  };
}

export function isEventEndValid(draft: EventTimingDraft): boolean {
  const { startsAt, endsAt } = eventTimingInstants(draft);
  return Number.isFinite(startsAt) && Number.isFinite(endsAt) && endsAt >= startsAt;
}

export function isEventTimingValid(draft: EventTimingDraft): boolean {
  return isTimeZone(draft.timeZone) && isEventEndValid(draft);
}
