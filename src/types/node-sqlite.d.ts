declare module "node:sqlite" {
  export interface StatementResultingChanges {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  }

  export type SQLInputValue =
    | null
    | number
    | bigint
    | string
    | NodeJS.ArrayBufferView;

  export interface StatementSync {
    all(...anonymousParameters: SQLInputValue[]): Array<Record<string, unknown>>;
    get(...anonymousParameters: SQLInputValue[]): Record<string, unknown> | undefined;
    run(...anonymousParameters: SQLInputValue[]): StatementResultingChanges;
  }

  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}
