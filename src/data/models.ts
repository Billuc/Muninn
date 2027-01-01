export type Block = NoteBlock | TodoBlock | MediaBlock | EventBlock | CodeBlock;

export interface Board {
  id: string;
  title: string;
  blocks: Block[];
  createdAt: number;
  updatedAt: number;
  favorite: boolean;
  tags: string[];
}

export interface NoteBlock {
  id: string;
  type: "note";
  title?: string;
  text: string;
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface TodoBlock {
  id: string;
  type: "todo";
  title?: string;
  items: TodoItem[];
  hideCompleted?: boolean;
}

export interface MediaBlock {
  id: string;
  type: "media";
  title?: string;
  mediaIds: string[];
}

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

export type RecurrenceEnd =
  | { kind: "never" }
  | { kind: "until"; date: string }
  | { kind: "count"; count: number };

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  /** Every N days, weeks, months or years. At least 1. */
  interval: number;
  /**
   * Days the series runs on, as ISO weekdays: 1 is Monday, 7 is Sunday. A
   * weekly rule repeats on each listed day; a daily rule keeps only those days.
   * An empty list means no weekday constraint. Ignored by monthly and yearly
   * rules.
   */
  byWeekday: number[];
  end: RecurrenceEnd;
  /**
   * Occurrences to skip. An entry matches an occurrence by ISO instant, by the
   * event time zone's calendar date (`YYYY-MM-DD`), or by its local date and
   * time of day (`YYYY-MM-DDTHH:mm`).
   */
  exceptions: string[];
}

export interface EventBlock {
  id: string;
  type: "event";
  title: string;
  /** ISO instant of the first occurrence, not a local wall-clock string. */
  startsAt: string;
  /** IANA zone the time was entered in, e.g. `Europe/Paris`. */
  timeZone: string;
  durationMinutes: number;
  recurrence: RecurrenceRule | null;
  reminderMinutes?: number;
}

export interface CodeBlock {
  id: string;
  type: "code";
  title?: string;
  language: string;
  code: string;
}

export interface MediaRecord {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  createdAt: number;
}
