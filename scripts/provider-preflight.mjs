// Production needs a way into Vercel AI Gateway: a key, or the sign-in Vercel gives the project. Never log either.
// A gateway problem is only a warning. The studio then says that AI isn't available, and the rest of the site still works.
if (process.env.VERCEL_ENV === "production" || process.argv.includes("--check")) {
  const token = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const response = token && await fetch("https://ai-gateway.vercel.sh/v1/credits", {
    headers: { Authorization: "Bearer " + token }, redirect: "error", signal: AbortSignal.timeout(12000),
  }).catch(() => null);
  const balance = response?.ok ? Number((await response.json().catch(() => null))?.balance) : NaN;
  if (!token) console.warn("AI Gateway: no key and no Vercel sign-in. AI ads will not work.");
  else if (!Number.isFinite(balance)) console.warn(`AI Gateway: access check failed (${response?.status ?? "network error"}).`);
  // Vercel only makes videos while the balance is at least $10.
  else console[balance < 10 ? "warn" : "log"](`AI Gateway: signed in.${balance < 10 ? " The credit balance is under $10, so videos will be refused." : ""}`);
}
