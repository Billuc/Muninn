import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { getUpcomingEvents } from "../data/storage";
import type { UpcomingEvent } from "../data/storage";

const MAX_EVENTS = 5;
const WINDOW_DAYS = 30;

function formatWhen(start: string): string {
  return new Date(start).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function UpcomingEvents() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    getUpcomingEvents(MAX_EVENTS, WINDOW_DAYS).then(setEvents);
  }, [revision.value]);

  return (
    <section class="dashboard-widget">
      <h2>Upcoming events</h2>
      {events.length === 0 ? (
        <p class="dashboard-empty">No events in the next {WINDOW_DAYS} days.</p>
      ) : (
        <ul class="dashboard-event-list">
          {events.map((event) => (
            <li key={`${event.blockId}-${event.start}`}>
              <a href={page("/board", { id: event.boardId })}>
                <span class="dashboard-event-title">{event.title || "Untitled event"}</span>
                <span class="dashboard-event-when">{formatWhen(event.start)}</span>
                <span class="dashboard-event-board">{event.boardTitle}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
