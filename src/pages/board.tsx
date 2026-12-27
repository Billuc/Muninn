import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import BoardHeader from "../islands/BoardHeader";
import BlockList from "../islands/BlockList";
import BoardActionBar from "../islands/BoardActionBar";
import BoardBacklinks from "../islands/BoardBacklinks";

export default function BoardPage() {
  return (
    <AppShell title="Board" currentPath="/boards" hideHeader>
      <Island component={BoardHeader} props={{ boardId: "" }} />
      <Island component={BlockList} props={{ boardId: "" }} />
      <Island component={BoardBacklinks} props={{ boardId: "" }} />
      <Island component={BoardActionBar} props={{ boardId: "" }} />
    </AppShell>
  );
}
