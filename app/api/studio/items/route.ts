import { answerError, Shown } from "@/lib/studio/providers";
import { isId, readData, whoIs } from "@/lib/studio/server";

export async function GET(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const { rows } = await pool.query("select data from studio_items where user_id = $1 and data->>'record' is distinct from 'storyboard' ", [user]);
    return Response.json(rows.map((r) => r.data));
  } catch (err) {
    return answerError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const item = await readData(req);
    if (item.record !== undefined || !isId(item.id)) throw new Shown("That ad couldn’t be read.", 400);
    await pool.query(
      `insert into studio_items (user_id, id, data) values ($1, $2, $3)
       on conflict (user_id, id) do update set data = excluded.data, updated_at = now()`,
      [user, item.id, item],
    );
    return Response.json({ ok: true });
  } catch (err) {
    return answerError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    await pool.query("delete from studio_items where user_id = $1 and id = $2", [user, new URL(req.url).searchParams.get("id")]);
    return Response.json({ ok: true });
  } catch (err) {
    return answerError(err);
  }
}
