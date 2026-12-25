// Offline comparison only. No account keys, uploads or API requests.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const usdPerSecond = { kling: 0.0562, frame: 0.035 };
const checks = ["identity", "grip", "label", "speech", "lipSync"];
export function comparison(rows) {
  // Price only successful, reviewed shots. Include the cost of rejected takes.
  if (!Array.isArray(rows) || !rows.length) throw Error("Provide matched presenter trials.");
  const results = Object.keys(usdPerSecond).map(model => {
    let cost = 0, seconds = 0, accepted = 0, attempts = 0;
    for (const trial of rows) {
      const runs = trial[model];
      if (!Number.isFinite(trial.seconds) || trial.seconds <= 0 || trial.seconds > 60 || !Array.isArray(runs) || !runs.length)
        throw Error("Each trial needs a duration and both models.");
      for (const run of runs) {
        if (!checks.every(key => typeof run[key] === "boolean")) throw Error("Incomplete review.");
        attempts++;
        cost += usdPerSecond[model] * trial.seconds;
        if (checks.every(key => run[key])) {
          accepted++;
          seconds += trial.seconds;
          break;
        }
      }
    }
    return { model, attempts, accepted, estimatedUSD: cost, perAcceptedSecond: seconds ? cost / seconds : null };
  });
  const eligible = results.filter(r => r.accepted === rows.length).sort((a,b) => a.estimatedUSD - b.estimatedUSD);
  return { results, lowestCostPassingModel: eligible[0]?.model ?? null };
}

// Stages equivalent inputs for a future author-approved trial. Keep private Studio files private.
export function requests(image, audio) {
  for (const value of [image, audio]) {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
      throw Error("Only public HTTPS benchmark fixtures are allowed.");
  }
  const input = { image_url: image, audio_url: audio, prompt: "Hold the product beside your face. Keep the complete label visible and speak in sync. No zoom." };
  return {
    frame: { url: "https://api.imagine.art/v1/video/generate", body: { model: "imagineart-frame-1.0", input: { ...input, resolution: "720p" } } },
    kling: { url: "https://queue.fal.run/fal-ai/kling-video/ai-avatar/v2/standard", body: input },
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(comparison(JSON.parse(readFileSync(0, "utf8"))), null, 2));
