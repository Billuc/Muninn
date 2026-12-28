import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useUtilsContext } from "noxt/runtime";
import useBoardChanges from "../components/useBoardChanges";
import { getUpcomingEvents } from "../data/storage";
import type { UpcomingEvent } from "../data/storage";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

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
  const [loading, setLoading] = useState(true);
  // Unfiltered: collects event occurrences across all boards.
  const revision = useBoardChanges();
  const { page } = useUtilsContext();

  useEffect(() => {
    let active = true;
    getUpcomingEvents(MAX_EVENTS, WINDOW_DAYS)
      .then((value) => {
        if (!active) return;
        setEvents(value);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast("Could not load upcoming events. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision]);

  return (
    <section class="dashboard-widget">
      <h2>Upcoming events</h2>
      {loading ? (
        <SkeletonLoader count={3} variant="list" label="Loading upcoming events" />
      ) : events.length === 0 ? (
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
