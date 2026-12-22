import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import BoardList from "../islands/BoardList";
import BoardSearch from "../islands/BoardSearch";
import CreateBoard from "../islands/CreateBoard";

export default function BoardsPage() {
  return (
    <AppShell title="Boards" currentPath="/boards">
      <Island component={CreateBoard} props={{}} />
      <Island component={BoardSearch} props={{}} />
      <Island component={BoardList} props={{}} />
    </AppShell>
  );
}
