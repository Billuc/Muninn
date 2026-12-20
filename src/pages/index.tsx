import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import UpcomingEvents from "../islands/UpcomingEvents";
import FavoriteBoards from "../islands/FavoriteBoards";

export default function HomePage() {
  return (
    <AppShell title="Muninn" currentPath="/">
      <div class="dashboard">
        <Island component={UpcomingEvents} props={{}} />
        <Island component={FavoriteBoards} props={{}} />
      </div>
    </AppShell>
  );
}
