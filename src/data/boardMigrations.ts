import { MigrationPipeline, type StorageValue } from "./migrations";
import type { Board } from "./models";

interface LegacyBoardV1 {
  id: string;
  title: string;
  cards?: Board["blocks"];
  blocks?: Board["blocks"];
  createdAt?: number;
  updatedAt?: number;
}

function migrationZero(value: StorageValue<any>): LegacyBoardV1 {
  return value.data as LegacyBoardV1;
}

function toV1(value: StorageValue<LegacyBoardV1>): Board {
  const now = Date.now();
  return {
    id: value.data.id,
    title: value.data.title,
    blocks: value.data.blocks ?? value.data.cards ?? [],
    createdAt: value.data.createdAt ?? now,
    updatedAt: value.data.updatedAt ?? now,
  };
}

export const boardMigrations = new MigrationPipeline(migrationZero).next(toV1);
