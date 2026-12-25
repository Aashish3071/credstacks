import { AsyncLocalStorage } from "node:async_hooks";

// Server logs correlate generation calls with one render and its retries.
// Do not log credentials, user IDs, prompts, URLs, media or response bodies.
export const usageScope = new AsyncLocalStorage<{ item?: string | null; shot?: number; job?: string; planning?: string }>();

export async function measured(url: string, init: RequestInit) {
  const scope = usageScope.getStore();
  if (!scope) return fetch(url, init);
  const router = url.startsWith("https://openrouter.ai/");
  const event = { event: "studio-usage", ...scope, provider: router ? "openrouter" : "fal",
    model: router ? "vision" : new URL(url).pathname.slice(1) };
  let response: Response;
  try { response = await fetch(url, init); }
  catch (error) {
    console.info(JSON.stringify({ ...event, status: "unknown" }));
    throw error;
  }
  const data = response.ok ? await response.clone().json().catch(() => null) : null;
  const request = router ? data?.id : data?.request_id ?? response.headers.get("x-fal-request-id");
  const usd = router ? data?.usage?.cost : undefined;
  console.info(JSON.stringify({ ...event, status: response.status,
    request: typeof request === "string" ? request : null,
    usd: typeof usd === "number" && Number.isFinite(usd) ? usd : null }));
  return response;
}
