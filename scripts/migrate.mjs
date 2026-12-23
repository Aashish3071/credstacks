// Runs the files in db/migrations that this database hasn't had yet, in name order.
// `npm run build` calls it first. On Vercel only production builds change the database.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!connectionString) {
  console.log("migrate: no DATABASE_URL, skipped");
} else if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log("migrate: not a production build, skipped");
} else {
  const dir = new URL("../db/migrations/", import.meta.url);
  const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();
  const db = new pg.Client({ connectionString, connectionTimeoutMillis: 15000 });
  await db.connect();
  try {
    await db.query("begin");
    // One build at a time.
    await db.query("select pg_advisory_xact_lock(712001)");
    await db.query("create table if not exists schema_migrations (name text primary key, run_at timestamptz not null default now())");
    const { rows } = await db.query("select name from schema_migrations");
    const done = new Set(rows.map((row) => row.name));
    for (const name of files.filter((file) => !done.has(file))) {
      await db.query(await readFile(new URL(name, dir), "utf8"));
      await db.query("insert into schema_migrations (name) values ($1)", [name]);
      console.log(`migrate: ran ${name}`);
    }
    await db.query("commit");
    console.log("migrate: up to date");
  } finally {
    await db.end();
  }
}
