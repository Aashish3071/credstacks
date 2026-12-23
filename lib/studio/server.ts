// Accounts and the database, on the server only. Neon is ordinary Postgres, so any Postgres works for local testing.
import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { Shown } from "./providers";

// The studio has accounts once the database, the sign-in secret and file storage are all set.
export const accountsOn = () => !!(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET && process.env.BLOB_READ_WRITE_TOKEN);

const ours = ["www.credstacks.com", "credstacks.com", process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];

function connect() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 });
  // Neon closes idle connections when it goes to sleep. Without this, that would crash the server.
  pool.on("error", (err) => console.error("idle database connection closed:", err.message));
  const auth = betterAuth({
    appName: "Credstacks",
    database: pool,
    baseURL: {
      allowedHosts: [...ours.filter((h): h is string => !!h), ...(process.env.VERCEL ? [] : ["localhost:*"])],
      protocol: process.env.VERCEL ? "https" : "http",
    },
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    session: { expiresIn: 60 * 60 * 24 * 30 },
    // Counted in the database, because each server instance has its own memory.
    rateLimit: { enabled: true, storage: "database" },
    telemetry: { enabled: false },
  });
  return { pool, auth };
}
let made: ReturnType<typeof connect> | null = null;
export function backend() {
  if (!accountsOn()) throw new Shown("Accounts aren’t set up yet.", 503);
  return (made ??= connect());
}

// Every studio route starts here. The person's id comes from their session, never from the request.
export async function whoIs(req: Request) {
  const { pool, auth } = backend();
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) throw new Shown("You’ve been signed out. Reload the page and sign in again.", 401);
  return { pool, user: session.user.id };
}

export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{24}$/.test(v);
export const filePath = (user: string, id: string) => `studio/${user}/${id}`;

export async function readData(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > 200_000) throw new Shown("That’s too much to save in one ad.", 413);
  const data = JSON.parse(text);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Shown("That couldn’t be read.", 400);
  return data;
}
