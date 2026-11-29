import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function getConnectionString() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return url;
}

const globalForDb = globalThis as typeof globalThis & {
  postgresClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.postgresClient ??
  postgres(getConnectionString(), {
    prepare: false,        // required for Supabase's transaction pooler
    max: 1,                // limit connections per serverless instance
    max_pipeline: 1,       // avoids hangs with older Supavisor transaction poolers
    connect_timeout: 10,   // fail fast instead of hanging
    query_timeout: 15,     // reject queries instead of waiting for the platform timeout
    idle_timeout: 20,      // drop idle connections before the pooler does
    max_lifetime: 60 * 5,  // recycle connections every 5 minutes
  });

globalForDb.postgresClient = client;

export const db = drizzle(client, { schema });
export const getDb = () => db;