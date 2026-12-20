import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import BoardHeader from "../islands/BoardHeader";
import BlockList from "../islands/BlockList";
import AddBlock from "../islands/AddBlock";

export default function BoardPage() {
  return (
    <AppShell title="Board" currentPath="/boards">
      <Island component={BoardHeader} props={{ boardId: "" }} />
      <Island component={AddBlock} props={{ boardId: "" }} />
      <Island component={BlockList} props={{ boardId: "" }} />
    </AppShell>
  );
}
