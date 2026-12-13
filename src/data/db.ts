export type SchemaDeclaration = Record<string, string>;

export interface IndexSpec {
  name: string;
  unique?: boolean;
  multiEntry?: boolean;
}

export interface StoreSpec {
  keyPath: string | null;
  autoIncrement: boolean;
  indexes: IndexSpec[];
}

export interface DatabaseVersion<
  TTables extends Record<string, unknown> = Record<string, unknown>,
> {
  version: number;
  stores: { [K in keyof TTables]: string };
  upgrade?: (tx: UpgradeTransaction) => void;
}

/**
 * A store declaration string that carries its row type at the type level.
 */
export type StoreDecl<T> = string & { readonly $$row: T };

/**
 * Strips the declaration prefixes (++, &, *, ~) from a column literal.
 */
type ColumnName<C extends string> = C extends `++${infer K}`
  ? K
  : C extends `&${infer K}`
    ? K
    : C extends `*${infer K}`
      ? K
      : C extends `~${infer K}`
        ? K
        : C;

/**
 * The row type inferred from declaration columns: every column is unknown.
 * declareStore("id", "title") -> { id: unknown; title: unknown }
 */
export type RowOf<C extends string[]> = { [Col in C[number] as ColumnName<Col>]: unknown };

/**
 * Builds a store declaration from column literals. The first column is the
 * keyPath, the rest are indexes; prefix with & (unique), * (multiEntry) or
 * ++ (auto-increment), or ~ for a plain non-indexed property.
 * declareStore("id", "title", "~blocks") -> "id, title, ~blocks"
 */
export function declareStore<C extends string[]>(...columns: C): StoreDecl<RowOf<C>> {
  return columns.join(", ") as StoreDecl<RowOf<C>>;
}

/**
 * The columns a schema must declare for each table: every required property of
 * the row, typed unknown, so a schema built from inferred (unknown-typed) rows
 * can be compared to it. Optional row properties are left out: they live on the
 * document without being part of the declared shape.
 */
export type DeclaredColumns<T> = {
  [K in keyof T]: {
    [P in keyof T[K] as undefined extends T[K][P] ? never : P]: unknown;
  };
};

/**
 * Maps a stores declaration to the table map it describes:
 * { boards: StoreDecl<Board> } -> { boards: Board }
 */
export type TablesOf<S extends Record<string, StoreDecl<any>>> = {
  [K in keyof S]: S[K] extends StoreDecl<infer R> ? R : never;
};

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false;

export interface SchemaDefinition {
  name: string;
  versions: DatabaseVersion[];
}

/**
 * Append-only schema builder. Each migrate() call declares the full desired
 * stores and returns a builder whose type is the new table map. build()
 * only compiles when the accumulated tables match the target Tables type.
 */
export class SchemaBuilder<
  TCurrent extends Record<string, unknown>,
  TTarget extends Record<string, unknown>,
> {
  constructor(private readonly definition: SchemaDefinition) {}

  migrate<S extends Record<string, StoreDecl<any>>>(migration: {
    stores: S;
    upgrade?: (tx: UpgradeTransaction) => void;
  }): SchemaBuilder<TablesOf<S>, TTarget> {
    const stores: Record<string, string> = {};
    for (const [name, declaration] of Object.entries(migration.stores)) {
      stores[name] = declaration;
    }
    return new SchemaBuilder({
      name: this.definition.name,
      versions: [
        ...this.definition.versions,
        { version: this.definition.versions.length + 1, stores, upgrade: migration.upgrade },
      ],
    });
  }

  build(
    ...mismatch: Equals<TCurrent, DeclaredColumns<TTarget>> extends true
      ? []
      : [error: "final schema does not match the target Tables type"]
  ): SchemaDefinition {
    return this.definition;
  }
}

export function schemaBuilder<TTarget extends Record<string, unknown>>(name: string) {
  return new SchemaBuilder<Record<string, never>, TTarget>({ name, versions: [] });
}

type SchemaOp =
  | ({ op: "createStore" | "recreateStore" } & { name: string } & StoreSpec)
  | { op: "deleteStore"; name: string }
  | ({ op: "createIndex" | "recreateIndex" } & { store: string } & IndexSpec)
  | { op: "deleteIndex"; store: string; name: string };

export function parseStores(declaration: SchemaDeclaration): Record<string, StoreSpec> {
  const stores: Record<string, StoreSpec> = {};
  for (const [name, spec] of Object.entries(declaration)) {
    const parts = spec
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    let keyPath: string | null = null;
    let autoIncrement = false;
    const indexes: IndexSpec[] = [];
    for (const part of parts) {
      if (part.startsWith("++")) {
        autoIncrement = true;
        keyPath = part.slice(2);
      } else if (part.startsWith("&")) {
        indexes.push({ name: part.slice(1), unique: true });
      } else if (part.startsWith("*")) {
        indexes.push({ name: part.slice(1), multiEntry: true });
      } else if (part.startsWith("~")) {
        // plain property: present on rows, not indexed
      } else if (keyPath === null) {
        keyPath = part;
      } else {
        indexes.push({ name: part });
      }
    }
    stores[name] = { keyPath, autoIncrement, indexes };
  }
  return stores;
}

export function diffSchemas(
  oldDeclaration: SchemaDeclaration,
  newDeclaration: SchemaDeclaration,
): SchemaOp[] {
  const ops: SchemaOp[] = [];
  const oldStores = parseStores(oldDeclaration);
  const newStores = parseStores(newDeclaration);
  for (const name of Object.keys(newStores)) {
    const next = newStores[name];
    const prev = oldStores[name];
    if (!prev) {
      ops.push({ op: "createStore", name, ...next });
      continue;
    }
    if (prev.keyPath !== next.keyPath || prev.autoIncrement !== next.autoIncrement) {
      ops.push({ op: "recreateStore", name, ...next });
      continue;
    }
    for (const index of next.indexes) {
      const existing = prev.indexes.find((item) => item.name === index.name);
      if (!existing) {
        ops.push({ op: "createIndex", store: name, ...index });
      } else if (existing.unique !== index.unique || existing.multiEntry !== index.multiEntry) {
        ops.push({ op: "recreateIndex", store: name, ...index });
      }
    }
    for (const index of prev.indexes) {
      if (!next.indexes.some((item) => item.name === index.name)) {
        ops.push({ op: "deleteIndex", store: name, name: index.name });
      }
    }
  }
  for (const name of Object.keys(oldStores)) {
    if (!newStores[name]) {
      ops.push({ op: "deleteStore", name });
    }
  }
  return ops;
}

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function createIndex(store: IDBObjectStore, index: IndexSpec): void {
  store.createIndex(index.name, index.name, {
    unique: index.unique ?? false,
    multiEntry: index.multiEntry ?? false,
  });
}

function applyOps(db: IDBDatabase, tx: IDBTransaction, ops: SchemaOp[]): void {
  for (const op of ops) {
    switch (op.op) {
      case "createStore": {
        const store = db.createObjectStore(op.name, {
          keyPath: op.keyPath ?? undefined,
          autoIncrement: op.autoIncrement,
        });
        for (const index of op.indexes) createIndex(store, index);
        break;
      }
      case "deleteStore":
        db.deleteObjectStore(op.name);
        break;
      case "recreateStore": {
        const request = tx.objectStore(op.name).getAll();
        request.onsuccess = () => {
          const rows = request.result;
          db.deleteObjectStore(op.name);
          const store = db.createObjectStore(op.name, {
            keyPath: op.keyPath ?? undefined,
            autoIncrement: op.autoIncrement,
          });
          for (const index of op.indexes) createIndex(store, index);
          for (const row of rows) store.put(row);
        };
        break;
      }
      case "createIndex":
      case "recreateIndex": {
        const store = tx.objectStore(op.store);
        if (op.op === "recreateIndex") store.deleteIndex(op.name);
        createIndex(store, op);
        break;
      }
      case "deleteIndex":
        tx.objectStore(op.store).deleteIndex(op.name);
        break;
    }
  }
}

export class Table<T = unknown> {
  constructor(private readonly getStore: (mode: IDBTransactionMode) => IDBObjectStore) {}

  get(key: IDBValidKey): Promise<T | undefined> {
    return promisify(this.getStore("readonly").get(key));
  }

  getAll(): Promise<T[]> {
    return promisify(this.getStore("readonly").getAll());
  }

  count(): Promise<number> {
    return promisify(this.getStore("readonly").count());
  }

  put(value: T, key?: IDBValidKey): Promise<IDBValidKey> {
    return promisify(this.getStore("readwrite").put(value, key));
  }

  add(value: T, key?: IDBValidKey): Promise<IDBValidKey> {
    return promisify(this.getStore("readwrite").add(value, key));
  }

  delete(key: IDBValidKey): Promise<void> {
    return promisify(this.getStore("readwrite").delete(key)).then(() => undefined);
  }

  clear(): Promise<void> {
    return promisify(this.getStore("readwrite").clear()).then(() => undefined);
  }

  where(index: string) {
    return {
      equals: (value: IDBValidKey): Promise<T[]> =>
        promisify(this.getStore("readonly").index(index).getAll(value)),
    };
  }

  each(callback: (value: T, cursor: IDBCursorWithValue) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = this.getStore("readwrite").openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          resolve();
          return;
        }
        callback(cursor.value as T, cursor);
        cursor.continue();
      };
      request.onerror = () => reject(request.error);
    });
  }
}

export class UpgradeTransaction {
  constructor(private readonly tx: IDBTransaction) {}

  table<T = unknown>(name: string): Table<T> {
    return new Table<T>((_mode) => this.tx.objectStore(name));
  }
}

export interface Database {
  readonly raw: IDBDatabase;
  readonly version: number;
  table<T = unknown>(name: string): Table<T>;
  close(): void;
}

export async function openDB<
  TTables extends Record<string, unknown> = Record<string, unknown>,
>(name: string, versions: DatabaseVersion<TTables>[]): Promise<Database> {
  if (versions.length === 0) {
    throw new Error("openDB requires at least one schema version");
  }
  versions.forEach((entry, index) => {
    if (entry.version !== index + 1) {
      throw new Error(
        `schema versions must be consecutive starting at 1, got ${entry.version} at index ${index}`,
      );
    }
  });

  const latest = versions[versions.length - 1];
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, latest.version);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const tx = request.transaction!;
      for (const entry of versions) {
        if (entry.version <= event.oldVersion) continue;
        const previous = versions[entry.version - 2]?.stores ?? {};
        applyOps(db, tx, diffSchemas(previous, entry.stores));
        entry.upgrade?.(new UpgradeTransaction(tx));
      }
    };
    request.onsuccess = () => {
      const raw = request.result;
      resolve({
        raw,
        version: raw.version,
        table<T = unknown>(name: string): Table<T> {
          return new Table<T>((mode) => raw.transaction(name, mode).objectStore(name));
        },
        close: () => raw.close(),
      });
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error(`openDB("${name}") blocked by another connection`));
  });
}
