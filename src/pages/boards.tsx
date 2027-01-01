import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import AssistantPanel from "../islands/AssistantPanel";
import BoardList from "../islands/BoardList";
import BoardSearch from "../islands/BoardSearch";
import CreateBoard from "../islands/CreateBoard";

export default function BoardsPage() {
  return (
    <AppShell title="Boards" currentPath="/boards" hideHeader>
      <header class="page-header boards-page-header">
        <h1>Boards</h1>
        <Island component={CreateBoard} props={{}} />
      </header>
      <Island component={BoardSearch} props={{}} />
      <Island component={BoardList} props={{}} />
      <Island component={AssistantPanel} props={{}} />
    </AppShell>
  );
}
