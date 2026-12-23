import { answerError } from "@/lib/studio/providers";
import { readData, whoIs } from "@/lib/studio/server";

export async function GET(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const { rows } = await pool.query("select data from studio_brands where user_id = $1", [user]);
    return Response.json(rows[0]?.data ?? null);
  } catch (err) {
    return answerError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    await pool.query(
      `insert into studio_brands (user_id, data) values ($1, $2)
       on conflict (user_id) do update set data = excluded.data, updated_at = now()`,
      [user, await readData(req)],
    );
    return Response.json({ ok: true });
  } catch (err) {
    return answerError(err);
  }
}
