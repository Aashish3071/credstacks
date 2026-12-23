// Keep preview builds independent of production credentials. Never log a key or response body.
if (process.env.VERCEL_ENV === "production" || process.argv.includes("--check")) {
  const fal = process.env.FAL_KEY?.trim() || process.env.FAL_API_KEY?.trim();
  const router = process.env.OPENROUTER_API_KEY?.trim();
  if (!fal) throw Error("FAL_KEY missing");
  if (!router) throw Error("OPENROUTER_API_KEY missing");

  async function check(url, authorization, valid) {
    const host = new URL(url).hostname;
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(url, {
        headers: { Authorization: authorization }, redirect: "error", signal: AbortSignal.timeout(12000),
      }).catch(() => null);
      if (response?.ok && valid(await response.json().catch(() => null))) {
        console.log(host + " read-only access verified");
        return;
      }
      if (attempt || (response && response.status < 500 && response.status !== 429)) {
        throw Error(host + " access check failed (" + (response?.status ?? "network error") + ")");
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  await Promise.all([
    check("https://api.fal.ai/v1/models/pricing?endpoint_id=fal-ai/flux/dev", "Key " + fal, x => Array.isArray(x?.prices)),
    check("https://openrouter.ai/api/v1/key", "Bearer " + router, x => !!x?.data),
  ]);
}
