// Sign-in, from the browser's side.
export type Person = { id: string; email: string };

// Where the link in the confirmation email ends up.
const CONFIRMED = "/studio?confirmed=1";

async function call(path: string, body?: object) {
  const res = await fetch(`/api/auth/${path}`, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (!res) throw new Error("Couldn’t reach Credstacks. Check your connection and try again.");
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) };
}

export async function currentPerson(): Promise<Person | null> {
  const { ok, data } = await call("get-session");
  if (!ok) throw new Error("Couldn’t open your account. Please reload the page.");
  return data?.user ? { id: data.user.id, email: data.user.email } : null;
}

const tooMany = "Too many tries. Wait a minute, then try again.";
const failed = "That didn’t work. Please try again.";

export async function enter(email: string, password: string, isNew: boolean): Promise<Person> {
  const { ok, status, data } = await call(isNew ? "sign-up/email" : "sign-in/email", { email, password, ...(isNew && { name: email.split("@")[0], callbackURL: CONFIRMED }) });
  if (ok) return { id: data.user.id, email: data.user.email };
  if (status === 429) throw new Error(tooMany);
  if (isNew && String(data?.code).startsWith("USER_ALREADY_EXISTS")) throw new Error("There’s already an account with this email. Log in instead.");
  if (!isNew && status === 401) throw new Error("That email and password don’t match.");
  if (status === 400 && data?.code === "INVALID_EMAIL") throw new Error("Please check the email address.");
  throw new Error(failed);
}

export async function signOut() {
  const { ok } = await call("sign-out", {});
  if (!ok) throw new Error("Couldn’t sign you out. Please try again.");
}

export async function sendConfirmation(email: string) {
  const { ok, status } = await call("send-verification-email", { email, callbackURL: CONFIRMED });
  if (!ok) throw new Error(status === 429 ? tooMany : "Couldn’t send the email. Please try again.");
}

export async function askForReset(email: string) {
  const { ok, status } = await call("request-password-reset", { email, redirectTo: "/reset" });
  if (!ok) throw new Error(status === 429 ? tooMany : failed);
}

export async function setPassword(token: string, newPassword: string) {
  const { ok, status, data } = await call("reset-password", { token, newPassword });
  if (ok) return;
  if (status === 429) throw new Error(tooMany);
  if (data?.code === "INVALID_TOKEN") throw new Error("This link has expired or was already used. Ask for a new one.");
  throw new Error(failed);
}

export async function signOutOthers() {
  const { ok } = await call("revoke-other-sessions", {});
  if (!ok) throw new Error(failed);
}

export async function deleteAccount(password: string) {
  const { ok, status, data } = await call("delete-user", { password });
  if (ok) return;
  if (status === 429) throw new Error(tooMany);
  if (data?.code === "INVALID_PASSWORD") throw new Error("That password isn’t right.");
  throw new Error("Couldn’t delete your account. Please try again.");
}
