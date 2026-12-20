import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import BoardHeader from "../islands/BoardHeader";
import BlockList from "../islands/BlockList";
import AddBlockFab from "../islands/AddBlockFab";

export default function BoardPage() {
  return (
    <AppShell title="Board" currentPath="/boards" hideHeader>
      <Island component={BoardHeader} props={{ boardId: "" }} />
      <Island component={BlockList} props={{ boardId: "" }} />
      <Island component={AddBlockFab} props={{ boardId: "" }} />
    </AppShell>
  );
}
