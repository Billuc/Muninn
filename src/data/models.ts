export type Block = NoteBlock | TodoBlock | MediaBlock;

export interface Board {
  id: string;
  title: string;
  blocks: Block[];
  createdAt: number;
  updatedAt: number;
  favorite: boolean;
}

export interface NoteBlock {
  id: string;
  type: "note";
  text: string;
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface TodoBlock {
  id: string;
  type: "todo";
  items: TodoItem[];
  hideCompleted?: boolean;
}

export interface MediaBlock {
  id: string;
  type: "media";
  mediaIds: string[];
}

export interface MediaRecord {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  createdAt: number;
}
