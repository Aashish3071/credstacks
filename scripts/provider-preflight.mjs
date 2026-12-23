const fal = process.env.FAL_KEY?.trim() || process.env.FAL_API_KEY?.trim()
const router = process.env.OPENROUTER_API_KEY?.trim()
if (!fal || !router) throw Error("Missing provider configuration")
async function check(url, authorization, valid) {
  const response = await fetch(url, {headers:{Authorization:authorization}, redirect:"error", signal:AbortSignal.timeout(12000)})
  if (!response.ok || !valid(await response.json())) throw Error("Provider preflight failed for " + new URL(url).hostname)
}
await Promise.all([
  check("https://api.fal.ai/v1/models/pricing?endpoint_id=fal-ai%2Fflux-2%2Fklein%2F9b%2Fedit", "Key "+fal, x=>x.prices?.length>0),
  check("https://openrouter.ai/api/v1/key", "Bearer "+router, x=>!!x.data)
])
