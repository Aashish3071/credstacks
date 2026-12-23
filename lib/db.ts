import { Pool } from "pg";

let pool: Pool | undefined;

/** The Neon database, or null when DATABASE_URL isn't set. Server code only. */
export function db() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (!pool) {
    pool = new Pool({ connectionString, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000, query_timeout: 8000 });
    // Neon closes idle connections when it sleeps. Without this, that would crash the server.
    pool.on("error", (err) => console.error("database connection lost:", err.message));
  }
  return pool;
}
