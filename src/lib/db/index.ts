import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

function getConnectionString() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return url;
}

export function getDb() {
  const conn =
    globalForDb.conn ??
    postgres(getConnectionString(), {
      max: 1,
      prepare: false,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.conn = conn;
  }

  return drizzle(conn, { schema });
}
