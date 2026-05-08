import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { env } from "../config/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;
export type DatabaseTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DatabaseExecutor = Database | DatabaseTransaction;

let pool: Pool | null = null;
let db: Database | null = null;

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

export function getDatabase() {
  db ??= drizzle(getDatabasePool(), { schema });
  return db;
}

export async function checkDatabaseHealth() {
  await getDatabase().execute(sql`select 1`);
}

export async function withDatabaseTransaction<T>(run: (tx: DatabaseTransaction) => Promise<T>) {
  return getDatabase().transaction(run);
}
