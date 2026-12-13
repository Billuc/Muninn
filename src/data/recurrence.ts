import type { EventBlock, RecurrenceRule } from "./models";

/**
 * Recurrence is stored as a rule and expanded on read: one block is one series
 * and no occurrence is written to IndexedDB.
 *
 * An event keeps the absolute instant of its first occurrence plus the IANA
 * zone the time was entered in. Steps are added on the wall clock of that zone,
 * so a 09:00 Paris event stays at 09:00 Paris across a DST boundary.
 */

/** Upper bound on generated occurrences, so a bad rule cannot loop forever. */
const MAX_OCCURRENCES = 1000;

const DAY_MS = 86_400_000;

export interface ZonedParts {
  year: number;
  /** 1-12 */
  month: number;
  /** 1-31 */
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface Occurrence {
  blockId: string;
  title: string;
  /** ISO instant */
  start: string;
  /** ISO instant */
  end: string;
  timeZone: string;
  durationMinutes: number;
}

export interface OccurrenceRange {
  /** Inclusive lower bound, epoch milliseconds. */
  start: number;
  /** Exclusive upper bound, epoch milliseconds. */
  end: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  formatters.set(timeZone, formatter);
  return formatter;
}

/** The viewer's zone, which is also the default zone for a new event. */
export function localTimeZone(): string {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Zones offered by the event editor when the runtime cannot enumerate them:
 * `Intl.supportedValuesOf("timeZone")` is the full IANA set on any current
 * engine, but older ones only implement a subset of `Intl`.
 */
const FALLBACK_TIME_ZONES = [
  "UTC",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Warsaw",
  "Europe/Moscow",
  "Africa/Cairo",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "America/Mexico_City",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Australia/Sydney",
  "Pacific/Auckland",
];

let cachedTimeZones: string[] | null = null;

/** Every IANA zone the runtime knows, for the event editor's suggestions. */
export function supportedTimeZones(): string[] {
  cachedTimeZones ??= readSupportedTimeZones();
  return cachedTimeZones;
}

function readSupportedTimeZones(): string[] {
  try {
    const zones = Intl.supportedValuesOf?.("timeZone");
    if (zones && zones.length > 0) return zones;
  } catch {
    // Engines without Intl.supportedValuesOf fall back to the short list.
  }
  return FALLBACK_TIME_ZONES;
}

/** Whether `value` names a zone this runtime can format with. */
export function isTimeZone(value: string): boolean {
  const timeZone = value.trim();
  if (!timeZone) return false;
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The wall clock of `timeZone` at `instant`. */
export function zonedParts(instant: number, timeZone: string): ZonedParts {
  const values: Record<string, string> = {};
  for (const part of formatterFor(timeZone).formatToParts(new Date(instant))) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour) % 24,
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

/** Offset of `timeZone` at `instant`, in milliseconds east of UTC. */
function zoneOffset(instant: number, timeZone: string): number {
  const parts = zonedParts(instant, timeZone);
  const wallAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return wallAsUtc - Math.floor(instant / 1000) * 1000;
}

/**
 * The instant at which `timeZone` shows the given wall clock. A wall clock
 * skipped by a spring-forward transition resolves to the same offset shift the
 * zone applied, i.e. 02:30 becomes 03:30 rather than 01:30.
 */
export function zonedToInstant(parts: ZonedParts, timeZone: string): number {
  const wallAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const firstGuess = wallAsUtc - zoneOffset(wallAsUtc, timeZone);
  return wallAsUtc - zoneOffset(firstGuess, timeZone);
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** `YYYY-MM-DD` of a wall clock. */
export function dateKeyOf(parts: ZonedParts): string {
  return `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}`;
}

/** `YYYY-MM-DD` shown by `timeZone` at `instant`. */
export function timeZoneDateKey(instant: number, timeZone: string): string {
  return dateKeyOf(zonedParts(instant, timeZone));
}

/**
 * Ways to name one occurrence of a series, used to match `exceptions` entries:
 * the ISO instant, the zone's calendar date, and the zone's date and time.
 */
export function occurrenceKeys(instant: number, timeZone: string): string[] {
  const parts = zonedParts(instant, timeZone);
  const date = dateKeyOf(parts);
  return [
    new Date(instant).toISOString(),
    date,
    `${date}T${pad(parts.hour)}:${pad(parts.minute)}`,
  ];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function shiftDate(
  year: number,
  month: number,
  day: number,
  days: number,
): { year: number; month: number; day: number } {
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * DAY_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function intervalOf(rule: RecurrenceRule): number {
  const interval = Math.floor(rule.interval);
  return Number.isFinite(interval) && interval >= 1 ? interval : 1;
}

/**
 * Date of the occurrence `step` intervals after the first one. Monthly and
 * yearly steps clamp the day to the end of the target month, so 31 January plus
 * one month is 28 or 29 February rather than 3 March.
 */
function stepDate(
  base: ZonedParts,
  rule: RecurrenceRule,
  step: number,
): { year: number; month: number; day: number } {
  const amount = step * intervalOf(rule);
  if (rule.frequency === "daily") return shiftDate(base.year, base.month, base.day, amount);
  if (rule.frequency === "weekly") {
    return shiftDate(base.year, base.month, base.day, amount * 7);
  }
  if (rule.frequency === "monthly") {
    const months = base.year * 12 + (base.month - 1) + amount;
    const year = Math.floor(months / 12);
    const month = months - year * 12 + 1;
    return { year, month, day: Math.min(base.day, daysInMonth(year, month)) };
  }
  const year = base.year + amount;
  return { year, month: base.month, day: Math.min(base.day, daysInMonth(year, base.month)) };
}

function occurrenceInstant(
  base: ZonedParts,
  rule: RecurrenceRule,
  step: number,
  timeZone: string,
): number {
  const date = stepDate(base, rule, step);
  return zonedToInstant(
    { ...date, hour: base.hour, minute: base.minute, second: base.second },
    timeZone,
  );
}

/**
 * Step index the rule is roughly at on `target`, so a long-running series is
 * not walked occurrence by occurrence up to the viewed range.
 */
function estimatedStep(
  base: ZonedParts,
  rule: RecurrenceRule,
  timeZone: string,
  target: number,
): number {
  const at = zonedParts(target, timeZone);
  const interval = intervalOf(rule);
  const dayDiff =
    (Date.UTC(at.year, at.month - 1, at.day) - Date.UTC(base.year, base.month - 1, base.day)) /
    DAY_MS;
  if (rule.frequency === "daily") return Math.max(0, Math.floor(dayDiff / interval));
  if (rule.frequency === "weekly") {
    return Math.max(0, Math.floor(dayDiff / (7 * interval)));
  }
  if (rule.frequency === "monthly") {
    const months = at.year * 12 + at.month - (base.year * 12 + base.month);
    return Math.max(0, Math.floor(months / interval));
  }
  return Math.max(0, Math.floor((at.year - base.year) / interval));
}

/**
 * `kind: "until"` takes a calendar date, which ends at the last instant of that
 * date in the event's zone, or a full ISO instant.
 */
function untilInstant(date: string, timeZone: string): number {
  const calendarDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (calendarDate) {
    return zonedToInstant(
      {
        year: Number(calendarDate[1]),
        month: Number(calendarDate[2]),
        day: Number(calendarDate[3]),
        hour: 23,
        minute: 59,
        second: 59,
      },
      timeZone,
    );
  }
  const parsed = Date.parse(date);
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
}

/**
 * Occurrences of `event` starting inside `range`, or every occurrence the rule
 * generates when no range is given. `exceptions` are removed after the rule has
 * counted its occurrences, like an iCalendar EXDATE.
 */
export function expandEvent(event: EventBlock, range?: OccurrenceRange): Occurrence[] {
  const startsAt = Date.parse(event.startsAt);
  if (Number.isNaN(startsAt)) return [];

  const timeZone = event.timeZone || "UTC";
  const duration = Math.max(0, event.durationMinutes) * 60_000;
  const rule = event.recurrence;
  const base = zonedParts(startsAt, timeZone);
  const exceptions = new Set(rule?.exceptions ?? []);
  const until = rule?.end.kind === "until" ? untilInstant(rule.end.date, timeZone) : null;
  const counted = rule?.end.kind === "count" ? Math.floor(rule.end.count) : null;
  const total = rule ? Math.min(Math.max(0, counted ?? MAX_OCCURRENCES), MAX_OCCURRENCES) : 1;

  const occurrences: Occurrence[] = [];
  const firstStep =
    rule && range ? Math.max(0, estimatedStep(base, rule, timeZone, range.start) - 2) : 0;
  for (let step = firstStep; step < total; step += 1) {
    const start = rule && step > 0 ? occurrenceInstant(base, rule, step, timeZone) : startsAt;
    if (until !== null && start > until) break;
    if (range && start >= range.end) break;
    if (range && start < range.start) continue;
    if (occurrenceKeys(start, timeZone).some((key) => exceptions.has(key))) continue;
    occurrences.push({
      blockId: event.id,
      title: event.title,
      start: new Date(start).toISOString(),
      end: new Date(start + duration).toISOString(),
      timeZone,
      durationMinutes: event.durationMinutes,
    });
  }
  return occurrences;
}

/** Human-readable summary of a rule, for the block editor and the calendar. */
export function formatRecurrence(rule: RecurrenceRule | null): string {
  if (!rule) return "One-off";
  const interval = intervalOf(rule);
  const unit = { daily: "day", weekly: "week", monthly: "month", yearly: "year" }[
    rule.frequency
  ];
  const base = interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`;
  if (rule.end.kind === "never") return base;
  if (rule.end.kind === "until") return `${base} until ${rule.end.date}`;
  const count = Math.floor(rule.end.count);
  return `${base}, ${count} occurrence${count === 1 ? "" : "s"}`;
}

/** One instant rendered on the wall clock of `timeZone`. */
export function formatZoneDateTime(instant: number | string, timeZone: string): string {
  const value = typeof instant === "string" ? Date.parse(instant) : instant;
  if (Number.isNaN(value)) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
