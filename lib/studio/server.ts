// Accounts and the check every studio route starts with. Server only.
import { del, list } from "@vercel/blob";
import { betterAuth } from "better-auth";
import { after } from "next/server";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { mailOn, sendMail } from "./mail";
import { Shown } from "./providers";

// The studio has accounts once the database, the sign-in secret and file storage are all set.
export const accountsOn = () => !!(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET && process.env.BLOB_READ_WRITE_TOKEN);

const ours = ["www.credstacks.com", "credstacks.com", process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];

// Removes every file in someone's folder, including any the database has lost track of.
async function deleteFiles(user: string) {
  for (;;) {
    const { blobs } = await list({ prefix: filePath(user, ""), limit: 1000 });
    if (!blobs.length) return;
    await del(blobs.map((b) => b.url));
  }
}

function connect() {
  const pool = db()!;
  const auth = betterAuth({
    appName: "Credstacks",
    database: pool,
    baseURL: {
      allowedHosts: [...ours.filter((h): h is string => !!h), ...(process.env.VERCEL ? [] : ["localhost:*"])],
      protocol: process.env.VERCEL ? "https" : "http",
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      // Whoever knew the old password is logged out everywhere.
      revokeSessionsOnPasswordReset: true,
      ...(mailOn() && {
        sendResetPassword: ({ user, url }) =>
          sendMail(user.email, {
            subject: "Set a new password",
            line: `Someone asked to reset the password for your ${site.name} account.`,
            button: "Set a new password",
            url,
            note: "The link works for one hour. If this wasn’t you, ignore this email and your password stays the same.",
          }),
      }),
    },
    ...(mailOn() && {
      emailVerification: {
        sendOnSignUp: true,
        expiresIn: 60 * 60 * 24,
        sendVerificationEmail: ({ user, url }) =>
          sendMail(user.email, {
            subject: "Confirm your email",
            line: `Confirm this address to finish setting up your ${site.name} account.`,
            button: "Confirm my email",
            url,
            note: "The link works for 24 hours. If you didn’t create an account, ignore this email.",
          }),
      },
    }),
    user: {
      // The files go first. If that fails the account stays, so the person can try again. Everything in the
      // database goes with the account.
      deleteUser: { enabled: true, beforeDelete: (user) => deleteFiles(user.id) },
    },
    // Emails go out after the answer, so its speed doesn't show whether an address has an account.
    advanced: { backgroundTasks: { handler: (work) => after(work) } },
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
  if (!session) throw new Shown("You’ve been logged out. Reload the page and log in again.", 401);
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
