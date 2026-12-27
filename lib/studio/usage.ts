import { AsyncLocalStorage } from "node:async_hooks";

// Server logs correlate generation calls with one render and its retries.
// Do not log credentials, user IDs, prompts, URLs, media or response bodies.
export const usageScope = new AsyncLocalStorage<{ item?: string | null; shot?: number; job?: string; planning?: string }>();

const money = (v: unknown) => {
  const n = typeof v === "string" || typeof v === "number" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

// What the gateway says a call cost, when it says so.
export function note(model: string, status: "ok" | "failed" | "started", metadata?: unknown) {
  const gateway = (metadata as { gateway?: { cost?: unknown; generationId?: unknown } } | undefined)?.gateway;
  console.info(JSON.stringify({ event: "studio-usage", ...usageScope.getStore(), model, status,
    request: typeof gateway?.generationId === "string" ? gateway.generationId : null, usd: money(gateway?.cost) }));
}
