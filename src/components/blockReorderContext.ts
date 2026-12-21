import { createContext } from "preact";

export type BlockReorderContextValue = {
  pickedId: string | null;
  onPick: (blockId: string, trigger: HTMLButtonElement) => void;
};

export const BlockReorderContext = createContext<BlockReorderContextValue>({
  pickedId: null,
  onPick: () => {},
});
