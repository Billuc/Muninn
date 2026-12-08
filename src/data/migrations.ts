export interface StorageValue<T> {
  version: number;
  data: T;
}

export type Migration<T> = (data: StorageValue<any>) => T;

export class MigrationPipeline<T> {
  private readonly migrationFn: Migration<T>;
  private readonly _version: number;

  constructor(migrationFn: Migration<T>, version = 0) {
    this.migrationFn = migrationFn;
    this._version = version;
  }

  next<U>(migrationFn: (data: StorageValue<T>) => U): MigrationPipeline<U> {
    return new MigrationPipeline(
      (value: StorageValue<any>) => {
        if (typeof value.version === "number" && value.version > this._version) {
          return value.data as U;
        }
        const migrated = this.migrationFn(value);
        return migrationFn({ version: value.version, data: migrated });
      },
      this._version + 1,
    );
  }

  run(value: StorageValue<any> | T | any): T {
    const normalized =
      value &&
      typeof value === "object" &&
      "data" in value &&
      typeof (value as StorageValue<any>).version === "number"
        ? (value as StorageValue<any>)
        : { version: 0, data: value };
    return this.migrationFn(normalized);
  }

  get version(): number {
    return this._version;
  }
}
