import { h } from "preact";
import { Island } from "noxt";
import AppShell from "../components/AppShell";
import AssistantPanel from "../islands/AssistantPanel";
import BoardHeader from "../islands/BoardHeader";
import BlockList from "../islands/BlockList";
import BoardActionBar from "../islands/BoardActionBar";
import BoardBacklinks from "../islands/BoardBacklinks";

export default function BoardPage() {
  return (
    <AppShell title="Board" currentPath="/boards" hideHeader>
      <div class="board-page-flex">
        <Island component={BoardHeader} props={{ boardId: "" }} />
        <Island component={BlockList} props={{ boardId: "" }} />
        <div class="board-page-spacer" />
        <Island component={BoardBacklinks} props={{ boardId: "" }} />
      </div>
      <Island component={BoardActionBar} props={{ boardId: "" }} />
      <Island component={AssistantPanel} props={{}} />
    </AppShell>
  );
}
