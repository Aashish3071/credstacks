// Temporary and read only: lists what is in the database, without printing any row contents.
import pg from "pg";

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const db = new pg.Client({ connectionString, connectionTimeoutMillis: 15000 });
await db.connect();
await db.query("begin transaction read only");
const { rows } = await db.query(`
  select n.nspname s, c.relname t, c.relkind k, pg_get_userbyid(c.relowner) owner, pg_total_relation_size(c.oid) size,
    (select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = c.oid and attnum > 0 and not attisdropped) cols
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where c.relkind in ('r','p','v','m','f') and n.nspname not in ('pg_catalog','information_schema') and n.nspname not like 'pg_toast%'
  order by 1, 2`);
for (const r of rows) {
  let n = "-";
  if (r.k !== "v") {
    try {
      await db.query("savepoint a");
      n = (await db.query(`select count(*) n from ${pg.escapeIdentifier(r.s)}.${pg.escapeIdentifier(r.t)}`)).rows[0].n;
    } catch (e) {
      await db.query("rollback to savepoint a");
      n = `(${e.code})`;
    }
  }
  console.log(`TABLE ${r.s}.${r.t} kind=${r.k} rows=${n} size=${r.size} owner=${r.owner} cols=${r.cols}`);
}
const q = async (label, sql) => { for (const r of (await db.query(sql)).rows) console.log(label, JSON.stringify(r)); };
await q("FK", `select conrelid::regclass::text child, confrelid::regclass::text parent from pg_constraint where contype='f' and connamespace not in ('pg_catalog'::regnamespace)`);
await q("DB", `select datname from pg_database where not datistemplate`);
await q("TYPE", `select n.nspname s, t.typname t from pg_type t join pg_namespace n on n.oid=t.typnamespace where t.typtype='e'`);
await q("FUNC", `select n.nspname s, p.proname f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'`);
await q("EXT", `select extname from pg_extension`);
await q("CONN", `select usename, application_name, count(*) n from pg_stat_activity where datname=current_database() group by 1,2`);
await db.query("rollback");
await db.end();
