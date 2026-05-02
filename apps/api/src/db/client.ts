import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

import { env } from "../config/env";

export type DatabaseExecutor = {
  query: <T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) => Promise<QueryResult<T>>;
};

let pool: Pool | null = null;

export class DatabaseConfigurationError extends Error {
  constructor(message = "Database connection is not configured.") {
    super(message);
    this.name = "DatabaseConfigurationError";
  }
}

export function isDatabaseConfigured() {
  return Boolean(env.databaseUrl);
}

export function getDatabasePool() {
  if (!env.databaseUrl) {
    throw new DatabaseConfigurationError("DATABASE_URL is not configured on the API.");
  }

  pool ??= new Pool({
    connectionString: env.databaseUrl,
    ssl:
      env.databaseSslMode === "disable"
        ? undefined
        : {
            rejectUnauthorized: false,
          },
  });

  return pool;
}

export async function withDatabaseTransaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await getDatabasePool().connect();

  try {
    await client.query("begin");
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
