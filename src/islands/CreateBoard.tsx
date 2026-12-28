import { Fragment, h } from "preact";
import { useState } from "preact/hooks";
import { createId } from "../data/storage";
import type { Board } from "../data/models";
import useBoardService from "../components/useBoardService";
import CreateBoardDialog from "../components/CreateBoardDialog";
import Button from "../components/ui/Button";
import Icon from "../components/Icon";

function newBoard(title: string): Omit<Board, "updatedAt"> {
  return {
    id: createId(),
    title,
    blocks: [],
    createdAt: Date.now(),
    favorite: false,
    tags: [],
  };
}

export default function CreateBoard() {
  const [open, setOpen] = useState(false);
  const service = useBoardService();

  async function create(title: string): Promise<boolean> {
    return Boolean(await service.createBoard(newBoard(title)));
  }

  return (
    <Fragment>
      <Button
        variant="primary"
        size="sm"
        class="create-board-trigger"
        aria-label="Create board"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" />
        <span>Create board</span>
      </Button>
      {open ? <CreateBoardDialog onCreate={create} onClose={() => setOpen(false)} /> : null}
    </Fragment>
  );
}
