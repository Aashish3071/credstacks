import { answerError, Shown } from "@/lib/studio/providers";
import { isId, readData, whoIs } from "@/lib/studio/server";
import { readPack } from "@/lib/studio/recipes";
import { readConcept } from "@/lib/studio/story";

// A storyboard is a private draft in the existing account store. Its photo is retained by the same cleanup rules as ads.
export async function GET(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const { rows } = await pool.query(
      `select data from studio_items where user_id=$1 and data->>'record'='storyboard' order by updated_at desc`,
      [user],
    );
    return Response.json(
      rows.map((r) => r.data),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return answerError(error);
  }
}

export async function PUT(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const data = await readData(req);
    const pack = data.pack && typeof data.pack === "object" ? readPack(data.pack as Record<string, unknown>) : null;
    if (
      !isId(data.id) ||
      !pack ||
      !isId(pack.photo) ||
      !Array.isArray(data.messages) ||
      !data.messages.length ||
      !Array.isArray(data.concepts) ||
      data.concepts.length !== 3 ||
      ![0, 1, 2].includes(Number(data.selected)) ||
      (data.item !== undefined && !isId(data.item))
    )
      throw new Shown("Invalid storyboard.", 400);
    const concepts = data.concepts.map((c) => readConcept(c, pack, undefined, { voice: true, presenter: true }));
    if (concepts.some((c) => !c)) throw new Shown("Choose three complete concepts.", 400);
    const project = {
      record: "storyboard",
      id: data.id,
      pack,
      messages: data.messages.slice(0, 12).map((m) => String(m).slice(0, 800)),
      concepts,
      selected: Number(data.selected),
      mode: data.mode==="custom" ? "custom" : "auto",
      stage: ["creator","board","review"].includes(String(data.stage)) ? String(data.stage) : "concept",
      prompt:typeof data.prompt==="string"?data.prompt.slice(0,1500):undefined,
      facts:typeof data.facts==="string"?data.facts.slice(0,300):undefined,
      reuseStyle:data.reuseStyle===true,
      updated: Date.now(),
      item: data.item,
    };
    const result = await pool.query(
      `insert into studio_items (user_id,id,data)
      select $1,$2,$3 where exists(select 1 from studio_files where user_id=$1 and id=$4)
      on conflict(user_id,id) do update set data=excluded.data, updated_at=now()
      where studio_items.data->>'record'='storyboard' and (studio_items.data->>'item' is null or studio_items.data->>'item'=excluded.data->>'item')`,
      [user, project.id, project, pack.photo],
    );
    if (!result.rowCount) throw new Shown("Reload the project to check its photo or render status.", 409);
    return Response.json({ ok: true });
  } catch (error) {
    return answerError(error);
  }
}
