// Temporary and read only: shows when the older tables were last used and what is connected.
import pg from "pg";

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const db = new pg.Client({ connectionString, connectionTimeoutMillis: 15000, application_name: "list-tables" });
await db.connect();
await db.query("begin transaction read only");
const q = async (label, sql) => { for (const r of (await db.query(sql)).rows) console.log(label, JSON.stringify(r)); };
await q("CONN", `select pid, usename, application_name app, client_addr is not null remote, state, backend_start, state_change, left(regexp_replace(query, '\\s+', ' ', 'g'), 90) q from pg_stat_activity where datname=current_database() order by backend_start`);
await q("STAT", `select schemaname s, relname t, n_tup_ins ins, n_tup_upd upd, n_tup_del del, seq_scan, idx_scan, last_seq_scan, last_idx_scan from pg_stat_user_tables where relname ~ '[A-Z]' and schemaname='public'`);
await q("RESET", `select stats_reset, pg_postmaster_start_time() up from pg_stat_database where datname=current_database()`);
await q("ARTICLE", `select min("createdAt") a, max("createdAt") b, max("retrievedAt") r, sum("viewCount") views from "Article"`);
await q("CHANNEL", `select min("createdAt") a, max("createdAt") b, max("lastFetchedAt") fetched from "Channel"`);
await q("TOOL", `select min("createdAt") a, max("createdAt") b, sum("clicksCount") clicks from "ToolAffiliate"`);
await db.query("rollback");
await db.end();
