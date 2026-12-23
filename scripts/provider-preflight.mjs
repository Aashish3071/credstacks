const fal = process.env.FAL_KEY?.trim() || process.env.FAL_API_KEY?.trim()
const router = process.env.OPENROUTER_API_KEY?.trim()
if (!fal) throw Error("FAL_KEY missing in Preview")
if (!router) throw Error("OPENROUTER_API_KEY missing in Preview")
async function check(url, authorization, valid) {
  const response = await fetch(url, {headers:{Authorization:authorization}, redirect:"error", signal:AbortSignal.timeout(12000)})
  if (!response.ok || !valid(await response.json())) throw Error("Provider preflight failed for " + new URL(url).hostname + " HTTP " + response.status)
}
await Promise.all([
  check("https://api.fal.ai/v1/models/pricing?endpoint_id=fal-ai/flux/dev", "Key "+fal, x=>Array.isArray(x.prices)),
  check("https://openrouter.ai/api/v1/key", "Bearer "+router, x=>!!x.data)
])
