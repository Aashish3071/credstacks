// Sign-in, from the browser's side.
export type Person = { id: string; email: string };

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

export async function enter(email: string, password: string, isNew: boolean): Promise<Person> {
  const { ok, status, data } = await call(isNew ? "sign-up/email" : "sign-in/email", { email, password, ...(isNew && { name: email.split("@")[0] }) });
  if (ok) return { id: data.user.id, email: data.user.email };
  if (status === 429) throw new Error("Too many tries. Wait a minute, then try again.");
  if (isNew && String(data?.code).startsWith("USER_ALREADY_EXISTS")) throw new Error("There’s already an account with this email. Sign in instead.");
  if (!isNew && status === 401) throw new Error("That email and password don’t match.");
  if (status === 400 && data?.code === "INVALID_EMAIL") throw new Error("Please check the email address.");
  throw new Error("That didn’t work. Please try again.");
}

export async function signOut() {
  const { ok } = await call("sign-out", {});
  if (!ok) throw new Error("Couldn’t sign you out. Please try again.");
}
