import { del, get } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { answerError, Shown } from "@/lib/studio/providers";
import { filePath, isId, whoIs } from "@/lib/studio/server";

const MAX_FILES = 1000;

// Gives the browser a short-lived pass to upload one file straight to storage. Files can be larger than Vercel lets a request be.
export async function POST(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const body = (await req.json()) as HandleUploadBody;
    return Response.json(
      await handleUpload({
        body,
        request: req,
        onBeforeGenerateToken: async (path) => {
          const id = path.split("/").pop();
          if (!isId(id) || path !== filePath(user, id)) throw new Shown("That file can’t be saved there.", 403);
          const { rowCount } = await pool.query(
            `insert into studio_files (user_id, id) select $1, $2
             where (select count(*) from studio_files where user_id = $1) < $3
             on conflict (user_id, id) do update set created_at = now()`,
            [user, id, MAX_FILES],
          );
          if (!rowCount) throw new Shown("Your storage is full. Delete some ads and photos, then try again tomorrow.", 409);
          return { allowedContentTypes: ["image/jpeg", "image/png", "video/mp4", "video/webm"], maximumSizeInBytes: 50 * 1024 * 1024, addRandomSuffix: false, allowOverwrite: true };
        },
      }),
    );
  } catch (err) {
    return answerError(err);
  }
}

export async function GET(req: Request) {
  try {
    const { user } = await whoIs(req);
    const id = new URL(req.url).searchParams.get("id");
    const file = isId(id) ? await get(filePath(user, id), { access: "private" }) : null;
    if (file?.statusCode !== 200) return Response.json({ error: "That file isn’t in your account." }, { status: 404 });
    return new Response(file.stream, {
      headers: { "Content-Type": file.blob.contentType, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    return answerError(err);
  }
}

// Removes files that no ad and no brand uses. Files under a day old stay, because they may belong to an ad that isn't saved yet.
export async function DELETE(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const { rows } = await pool.query(
      `select id from studio_files f where user_id = $1 and created_at < now() - interval '1 day'
       and not exists (select 1 from studio_items i where i.user_id = $1 and position(f.id in i.data::text) > 0)
       and not exists (select 1 from studio_brands b where b.user_id = $1 and position(f.id in b.data::text) > 0)
       limit 200`,
      [user],
    );
    const ids = rows.map((r) => r.id as string);
    if (ids.length) {
      await del(ids.map((id) => filePath(user, id)));
      await pool.query("delete from studio_files where user_id = $1 and id = any($2)", [user, ids]);
    }
    return Response.json({ removed: ids.length });
  } catch (err) {
    return answerError(err);
  }
}
