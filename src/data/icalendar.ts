import type { EventBlock, RecurrenceRule } from "./models";
import { zonedParts, zonedToInstant } from "./recurrence";
import type { ZonedParts } from "./recurrence";

const WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const UTF8 = new TextEncoder();

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatParameter(value: string): string {
  return /^[A-Za-z0-9/_-]+$/.test(value) ? value : `"${value.replace(/"/g, '\\"')}"`;
}

function formatLocal(parts: ZonedParts): string {
  return `${pad(parts.year, 4)}${pad(parts.month)}${pad(parts.day)}T${pad(parts.hour)}${pad(parts.minute)}${pad(parts.second)}`;
}

function formatUtc(instant: number): string {
  return new Date(instant)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function formatDuration(minutes: number, negative = false): string {
  const total = Math.max(0, Math.round(minutes));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const remainder = total % 60;
  const date = days > 0 ? `${days}D` : "";
  const time =
    hours > 0 || remainder > 0 || days === 0
      ? `T${hours > 0 ? `${hours}H` : ""}${remainder > 0 || (hours === 0 && days === 0) ? `${remainder}M` : ""}`
      : "";
  return `${negative && total > 0 ? "-" : ""}P${date}${time}`;
}

function foldLine(line: string): string {
  const segments: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75;
  for (const character of line) {
    const size = UTF8.encode(character).length;
    if (current && bytes + size > limit) {
      segments.push(current);
      current = character;
      bytes = size;
      limit = 74;
    } else {
      current += character;
      bytes += size;
    }
  }
  segments.push(current);
  return segments.join("\r\n ");
}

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
  if (Number.isNaN(parsed)) throw new Error("Invalid recurrence end date.");
  return parsed;
}

function recurrenceLines(rule: RecurrenceRule | null, timeZone: string): string[] {
  if (!rule) return [];
  const parts = [`FREQ=${rule.frequency.toUpperCase()}`];
  if (rule.interval > 1) parts.push(`INTERVAL=${Math.floor(rule.interval)}`);
  if (rule.frequency === "daily" || rule.frequency === "weekly") {
    const days = [...new Set(rule.byWeekday)]
      .filter((day) => day >= 1 && day <= 7)
      .sort((left, right) => left - right)
      .map((day) => WEEKDAYS[day - 1]);
    if (days.length > 0) parts.push(`BYDAY=${days.join(",")}`);
  }
  if (rule.end.kind === "count") parts.push(`COUNT=${Math.max(1, Math.floor(rule.end.count))}`);
  if (rule.end.kind === "until") {
    parts.push(`UNTIL=${formatUtc(untilInstant(rule.end.date, timeZone))}`);
  }
  return [`RRULE:${parts.join(";")}`];
}

function exceptionLines(event: EventBlock, timeZone: string): string[] {
  const base = zonedParts(Date.parse(event.startsAt), timeZone);
  return (event.recurrence?.exceptions ?? []).map((exception) => {
    const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(exception);
    if (date) {
      const local = `${date[1]}${date[2]}${date[3]}T${pad(base.hour)}${pad(base.minute)}${pad(base.second)}`;
      return `EXDATE;TZID=${formatParameter(timeZone)}:${local}`;
    }
    const local = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(exception);
    if (local) {
      const value = `${local[1]}${local[2]}${local[3]}T${local[4]}${local[5]}${local[6] ?? "00"}`;
      return `EXDATE;TZID=${formatParameter(timeZone)}:${value}`;
    }
    const parsed = Date.parse(exception);
    if (Number.isNaN(parsed)) throw new Error("Invalid recurrence exception.");
    return `EXDATE:${formatUtc(parsed)}`;
  });
}

function alarmLines(event: EventBlock): string[] {
  if (event.reminderMinutes === undefined) return [];
  const minutes = Math.max(0, Math.round(event.reminderMinutes));
  return [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(event.title || "Muninn event")}`,
    `TRIGGER:${formatDuration(minutes, true)}`,
    "END:VALARM",
  ];
}

export function serializeVEvent(event: EventBlock, now = Date.now()): string {
  const timeZone = event.timeZone || "UTC";
  const start = zonedParts(Date.parse(event.startsAt), timeZone);
  const lines = [
    "BEGIN:VEVENT",
    `UID:${escapeText(event.id)}`,
    `DTSTAMP:${formatUtc(now)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DTSTART;TZID=${formatParameter(timeZone)}:${formatLocal(start)}`,
    `DURATION:${formatDuration(event.durationMinutes)}`,
    ...recurrenceLines(event.recurrence, timeZone),
    ...exceptionLines(event, timeZone),
    ...alarmLines(event),
    "END:VEVENT",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

export function serializeCalendar(event: EventBlock, now = Date.now()): string {
  const vevent = serializeVEvent(event, now).replace(/\r\n$/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Muninn//CalDAV Sync//EN",
    "CALSCALE:GREGORIAN",
    vevent,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
