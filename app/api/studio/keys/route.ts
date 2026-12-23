import { cookies } from "next/headers";

// People used to bring their own AI keys, kept in cookies. Credstacks now uses its own keys only, so this just clears any
// old key cookie. It can go once the studio no longer calls it.
const old = ["cs_key_freemodel", "cs_key_fal"];
async function forget() {
  const jar = await cookies();
  for (const name of old) if (jar.has(name)) jar.delete({ name, path: "/api/studio" });
  return Response.json({ freemodel: false, fal: false });
}
export const GET = forget;
export const DELETE = forget;
