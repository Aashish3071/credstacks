// Pipe JSON lines from the Studio usage log into this script. Keep the billing key offline.
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

export async function reconcile(rows, lookup) {
  const seen = new Set();
  const requests = [];
  for (const row of rows) {
    const id = row.provider + "/" + row.request;
    if (row.request && seen.has(id)) continue;
    seen.add(id);
    requests.push({ ...row });
  }
  const fal = requests.filter(r => r.provider === "fal" && r.request);
  for (let i = 0; i < fal.length; i += 50) {
    const group = fal.slice(i, i + 50);
    const charges = await lookup(group.map(r => r.request));
    for (const row of group) {
      const matched = charges.filter(e => e.request_id === row.request);
      if (matched.length && matched.every(e => Number.isFinite(e.cost_total)))
        row.usd = matched.reduce((sum, e) => sum + e.cost_total, 0);
    }
  }
  const missing = requests.filter(r => !Number.isFinite(r.usd)).length;
  return { requests, missing, knownUSD: requests.reduce((n, r) => n + (Number.isFinite(r.usd) ? r.usd : 0), 0) };
}

async function lookup(ids) {
  if (!process.env.FAL_BILLING_KEY) return [];
  const url = new URL("https://api.fal.ai/v1/models/billing-events");
  url.searchParams.set("request_id", ids.join(","));
  if (process.env.BILLING_START) url.searchParams.set("start", process.env.BILLING_START);
  const records = [];
  for (let page = 0; page < 20; page++) {
    const res = await fetch(url, { redirect: "error", headers: { Authorization: "Key " + process.env.FAL_BILLING_KEY } });
    if (!res.ok) throw Error("Billing lookup failed (" + res.status + ")");
    const data = await res.json();
    records.push(...data.billing_events);
    if (!data.has_more) return records;
    if (!data.next_cursor) break;
    url.searchParams.set("cursor", data.next_cursor);
  }
  throw Error("Incomplete billing response");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const item = process.argv[2];
  if (!item) throw Error("Pass the render item ID and pipe in JSON usage logs.");
  const rows = [];
  const plans = [];
  for await (const line of createInterface({ input: process.stdin })) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    if (row.event !== "studio-usage") continue;
    if (row.item === item) rows.push(row);
    else if (!row.item && row.planning) plans.push(row);
  }
  if (!rows.length) throw Error("No matching render records");
  const linked = plans.filter(p => rows.some(r => r.planning === p.planning));
  if (!linked.length) console.error("Planning record unavailable. Subtotal excludes planning.");
  const result = await reconcile([...linked, ...rows], lookup);
  console.log(JSON.stringify(result, null, 2));
  if (result.missing) process.exitCode = 2;
}
