# CalDAV sync

Muninn can push event blocks directly from the browser to a CalDAV calendar collection. The
user's calendar app polls that collection and displays native reminders; Muninn does not run a
backend, send web pushes, or schedule notifications itself.

## Configuration

`/settings` accepts a calendar collection URL and either Basic credentials, a bearer token, or no
authentication. The settings record is stored in the IndexedDB `settings` store added by schema
version 4. **Disable sync** removes that record, including its credentials.

The browser connects directly to the configured endpoint, so the CalDAV server must permit CORS
from the Muninn origin. **Test connection** sends a CalDAV `REPORT` using the values currently in
the form. Saving is separate so a connection test does not silently change the active settings.

## Event mapping

`src/data/icalendar.ts` serializes each event as a `VCALENDAR` containing one `VEVENT`:

- `id` becomes `UID`; `title` becomes `SUMMARY` and the alarm `DESCRIPTION`.
- `startsAt` and `timeZone` become a wall-clock `DTSTART;TZID=...`.
- `durationMinutes` becomes an RFC 5545 `DURATION`.
- `recurrence` becomes `RRULE`, with `EXDATE` entries for exceptions.
- `reminderMinutes` becomes a display `VALARM` with a relative `TRIGGER`. A blank reminder omits
  the alarm, while zero produces `TRIGGER:PT0M`.

The serializer escapes text, uses CRLF line endings, and folds content lines to 75 UTF-8 octets.

## Synchronization

`src/services/caldavClient.ts` implements `PUT`, `DELETE`, and `REPORT`. Event resources are named
`<encoded-event-id>.ics` below the configured collection URL. `PUT` creates or replaces the whole
resource, and `DELETE` treats an already absent resource as success.

Board service mutations compare the committed boards and push added or changed events after the
local IndexedDB save. This includes editor saves, quick-add creation, and debounced inline title
edits. Deleting an event or its board deletes the corresponding remote resources. Outgoing
operations are queued in invocation order.

Sync is one-way and does not import calendar changes or resolve conflicts. Local saves remain
successful when a background request fails. Version 1 does not backfill existing events when
settings are saved, retry failed requests automatically, or perform a full reconciliation; create
or edit an event to push its current state.
