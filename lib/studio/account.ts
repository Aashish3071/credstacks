// Sign-in. Accounts are on when both public Supabase settings are present. Without them the studio
// works as before and keeps everything in this browser.
import type { SupabaseClient, User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const hasAccounts = !!(url && key);

let made: Promise<SupabaseClient> | null = null;
export const supabase = () => (made ??= import("@supabase/supabase-js").then((m) => m.createClient(url!, key!)));

// Calls back with the person now, and again whenever they sign in or out.
export function watchUser(tell: (user: User | null) => void) {
  let stop = () => {};
  let gone = false;
  supabase().then((s) => {
    if (gone) return;
    const { data } = s.auth.onAuthStateChange((_, session) => tell(session?.user ?? null));
    stop = () => data.subscription.unsubscribe();
  });
  return () => {
    gone = true;
    stop();
  };
}

export async function sendLink(email: string) {
  const { error } = await (await supabase()).auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/studio` } });
  if (!error) return;
  console.error("sign-in email failed:", error.message);
  if (error.status === 429) throw new Error("Too many sign-in emails were sent. Wait a few minutes, then try again.");
  throw new Error("We couldn’t send the email. Check the address and try again.");
}

export const signOut = async () => void (await (await supabase()).auth.signOut({ scope: "local" }));
