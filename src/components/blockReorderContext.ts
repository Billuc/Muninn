import { createContext } from "preact";

export type BlockReorderContextValue = {
  disabled: boolean;
  onOpenReorder: (blockId: string) => void;
};

export const BlockReorderContext = createContext<BlockReorderContextValue>({
  disabled: false,
  onOpenReorder: () => {},
});
