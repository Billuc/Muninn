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

/** Upper bound on steps walked, on top of the occurrence bound. */
const MAX_STEPS = 10_000;

/** Monday-first names, matching the Monday-based weekday offsets. */
const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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
  return [new Date(instant).toISOString(), date, `${date}T${pad(parts.hour)}:${pad(parts.minute)}`];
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

/** Monday-based weekday offsets (0 = Monday) of `byWeekday`, deduplicated. */
function weekdayOffsets(rule: RecurrenceRule): number[] {
  const offsets = new Set<number>();
  for (const day of rule.byWeekday ?? []) {
    const weekday = Math.floor(day);
    if (weekday >= 1 && weekday <= 7) offsets.add(weekday - 1);
  }
  return [...offsets].sort((left, right) => left - right);
}

/** Monday-based weekday offset of a calendar date, 0 for Monday. */
function weekdayOffsetOf(date: { year: number; month: number; day: number }): number {
  return (new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay() + 6) % 7;
}

function instantOfDate(
  date: { year: number; month: number; day: number },
  base: ZonedParts,
  timeZone: string,
): number {
  return zonedToInstant(
    { ...date, hour: base.hour, minute: base.minute, second: base.second },
    timeZone,
  );
}

/**
 * Instants the rule produces on `step`, in ascending order. A weekly rule with
 * weekdays produces one per listed day inside that week; a daily rule produces
 * one only when the day is listed; everything else produces a single instant.
 */
function startsForStep(
  base: ZonedParts,
  rule: RecurrenceRule,
  timeZone: string,
  step: number,
): number[] {
  const offsets = weekdayOffsets(rule);
  if (rule.frequency === "weekly" && offsets.length > 0) {
    const weekStart = shiftDate(
      base.year,
      base.month,
      base.day,
      step * intervalOf(rule) * 7 - weekdayOffsetOf(base),
    );
    return offsets.map((offset) =>
      instantOfDate(
        shiftDate(weekStart.year, weekStart.month, weekStart.day, offset),
        base,
        timeZone,
      ),
    );
  }
  const date = stepDate(base, rule, step);
  if (rule.frequency === "daily" && offsets.length > 0) {
    if (!offsets.includes(weekdayOffsetOf(date))) return [];
  }
  return [instantOfDate(date, base, timeZone)];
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
 * generates when no range is given. `byWeekday` is applied by the rule itself;
 * `exceptions` are removed after the rule has counted its occurrences, like an
 * iCalendar EXDATE.
 */
export function expandEvent(event: EventBlock, range?: OccurrenceRange): Occurrence[] {
  const startsAt = Date.parse(event.startsAt);
  if (Number.isNaN(startsAt)) return [];

  const timeZone = event.timeZone || "UTC";
  const duration = Math.max(0, event.durationMinutes) * 60_000;
  const rule = event.recurrence;
  if (!rule) {
    if (range && (startsAt < range.start || startsAt >= range.end)) return [];
    return [occurrenceOf(event, startsAt, duration, timeZone)];
  }

  const base = zonedParts(startsAt, timeZone);
  const exceptions = new Set(rule.exceptions ?? []);
  const until = rule.end.kind === "until" ? untilInstant(rule.end.date, timeZone) : null;
  const counted = rule.end.kind === "count" ? Math.max(0, Math.floor(rule.end.count)) : null;
  const limit = Math.min(counted ?? MAX_OCCURRENCES, MAX_OCCURRENCES);
  // A counted series is short, so it is walked from the first occurrence and
  // `count` stays exact. An open one fast-forwards to the viewed range instead.
  const firstStep =
    range && counted === null
      ? Math.max(0, estimatedStep(base, rule, timeZone, range.start) - 2)
      : 0;

  const occurrences: Occurrence[] = [];
  let emitted = 0;
  for (let step = firstStep; emitted < limit; step += 1) {
    if (step - firstStep > MAX_STEPS) break;
    let finished = false;
    for (const start of startsForStep(base, rule, timeZone, step)) {
      if (start < startsAt) continue;
      if (until !== null && start > until) {
        finished = true;
        break;
      }
      if (range && start >= range.end) {
        finished = true;
        break;
      }
      if (emitted >= limit) {
        finished = true;
        break;
      }
      emitted += 1;
      if (range && start < range.start) continue;
      if (occurrenceKeys(start, timeZone).some((key) => exceptions.has(key))) continue;
      occurrences.push(occurrenceOf(event, start, duration, timeZone));
    }
    if (finished) break;
  }
  return occurrences;
}

function occurrenceOf(
  event: EventBlock,
  start: number,
  duration: number,
  timeZone: string,
): Occurrence {
  return {
    blockId: event.id,
    title: event.title,
    start: new Date(start).toISOString(),
    end: new Date(start + duration).toISOString(),
    timeZone,
    durationMinutes: event.durationMinutes,
  };
}

/** Human-readable summary of a rule, for the block editor and the calendar. */
export function formatRecurrence(rule: RecurrenceRule | null): string {
  if (!rule) return "One-off";
  const interval = intervalOf(rule);
  const unit = { daily: "day", weekly: "week", monthly: "month", yearly: "year" }[rule.frequency];
  const base = interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`;
  const offsets = weekdayOffsets(rule);
  const days =
    offsets.length > 0 && (rule.frequency === "daily" || rule.frequency === "weekly")
      ? ` on ${offsets.map((offset) => WEEKDAY_NAMES[offset]).join(", ")}`
      : "";
  const summary = `${base}${days}`;
  if (rule.end.kind === "never") return summary;
  if (rule.end.kind === "until") return `${summary} until ${rule.end.date}`;
  const count = Math.floor(rule.end.count);
  return `${summary}, ${count} occurrence${count === 1 ? "" : "s"}`;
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
