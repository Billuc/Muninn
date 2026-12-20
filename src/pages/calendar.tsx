import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import CalendarView from "../islands/CalendarView";

export default function CalendarPage() {
  return (
    <AppShell title="Calendar" currentPath="/calendar">
      <Island component={CalendarView} props={{}} />
    </AppShell>
  );
}
