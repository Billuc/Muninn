export type MutableRef<T> = { current: T };

export type DragItem = { id: string };

export type DragItemNoun = "block" | "to-do";

export type DragState<T extends DragItem> = {
  id: string;
  pointerId: number;
  handle: HTMLButtonElement;
  initialItems: T[];
  originalIndex: number;
  targetIndex: number;
  startX: number;
  startY: number;
  pointerY: number;
  offsetX: number;
  offsetY: number;
  left: number;
  top: number;
  width: number;
  height: number;
  active: boolean;
  dropping: boolean;
};

export type DragHandleHandlers = {
  onPointerDown: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

export type DragAnnounce = {
  position: (index: number, count: number) => void;
  moved: (index: number, count: number) => void;
  stayed: (index: number) => void;
  cancelled: () => void;
  saveError: () => void;
};

export type UseDragReorderOptions<T extends DragItem> = {
  items: T[];
  scope: string;
  itemNoun: DragItemNoun;
  disabled: boolean;
  keepActivity?: boolean;
  scrollRoot?: "window" | "list";
  onDraggingChange?: (dragging: boolean) => void;
  onReorder: (id: string, targetIndex: number) => Promise<void>;
};

export type DragContext<T extends DragItem> = {
  itemsRef: MutableRef<T[]>;
  listRef: MutableRef<HTMLElement | null>;
  dragRef: MutableRef<DragState<T> | null>;
  savingRef: MutableRef<boolean>;
  onReorderRef: MutableRef<(id: string, targetIndex: number) => Promise<void>>;
  onDraggingChangeRef: MutableRef<((dragging: boolean) => void) | undefined>;
  activity: { value: string };
  scope: string;
  disabled: boolean;
  keepActivity: boolean;
  scrollRoot: "window" | "list";
  announce: DragAnnounce;
  setDrag: (next: DragState<T> | null) => void;
  setSaving: (saving: boolean) => void;
};
