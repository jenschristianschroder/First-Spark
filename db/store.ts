export type QueryResult = { rows: Record<string, unknown>[]; rowCount?: number | null; affectedRows?: number };
export type Query = (sql: string, values: unknown[]) => Promise<QueryResult>;
export type Transaction = (statements: Statement[]) => Promise<unknown>;

export class Statement {
  sql: string;
  values: unknown[] = [];
  query: Query;
  constructor(sql: string, query: Query) { this.sql = sql; this.query = query; }
  bind(...values: unknown[]) { this.values = values; return this; }
  async first<T = Record<string, unknown>>(): Promise<T | null> {
    return (await this.query(this.sql, this.values)).rows[0] as T ?? null;
  }
  async all() { return this.query(this.sql, this.values); }
  async run() {
    const result = await this.query(this.sql, this.values);
    return { changes: result.rowCount ?? result.affectedRows ?? 0 };
  }
}

export class SqlStore {
  query: Query;
  transaction: Transaction;
  constructor(query: Query, transaction: Transaction) { this.query = query; this.transaction = transaction; }
  prepare(sql: string) { return new Statement(sql, this.query); }
  batch(statements: Statement[]) { return this.transaction(statements); }
}
