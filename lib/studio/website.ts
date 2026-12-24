import { resolve4 } from "node:dns/promises";
import { get } from "node:https";
import { isIP } from "node:net";

export function publicAddress(ip: string) {
  const [a, b, c] = ip.split(".").map(Number);
  return (
    isIP(ip) === 4 &&
    a > 0 &&
    a < 224 &&
    ![10, 127].includes(a) &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113)
  );
}

export function siteUrl(value: string) {
  const url = new URL(value.includes("://") ? value : "https://" + value);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
    url.hostname.endsWith(".local")
  )
    throw Error();
  url.hash = "";
  url.search = "";
  return url;
}

// Pin each TLS connection to a checked public IPv4 address. No cookies or credentials.
async function head(url: URL, signal: AbortSignal): Promise<{ html: string; redirect?: string }> {
  const [ip] = await resolve4(url.hostname);
  if (!ip || !publicAddress(ip)) throw Error();
  return new Promise((resolve, reject) => {
    const request = get(
      url,
      {
        signal,
        agent: false,
        family: 4,
        lookup: (_host, _options, callback) => callback(null, ip, 4),
        headers: { Accept: "text/html", "Accept-Encoding": "identity", "User-Agent": "CredstacksBrand/1.0" },
      },
      (response) => {
        const { statusCode: status, headers } = response;
        response.on("error", reject);
        if (status && [301, 302, 303, 307, 308].includes(status) && headers.location) {
          resolve({ html: "", redirect: headers.location });
          response.destroy();
          return;
        }
        if (status !== 200 || !/^text\/html\b/i.test(headers["content-type"] ?? "")) {
          reject(Error());
          response.destroy();
          return;
        }
        let html = "";
        response.setEncoding("utf8");
        response.on("data", (part: string) => {
          html += part;
          if (html.length >= 262144 || /<\/head>/i.test(part)) {
            resolve({ html: html.slice(0, 262144) });
            response.destroy();
          }
        });
        response.on("end", () => resolve({ html }));
      },
    );
    request.on("error", reject);
  });
}

export function metadata(html: string, product = false) {
  const fields = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]{1,4096}>/gi)) {
    const attrs = Object.fromEntries(
      Array.from(tag.matchAll(/\b(name|property|content)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi), (m) => [
        m[1].toLowerCase(),
        m[2] ?? m[3],
      ]),
    );
    fields.set((attrs.property || attrs.name || "").toLowerCase(), attrs.content || "");
  }
  const clean = (s: string) =>
    s
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
  return {
    name: clean(
      (product ? fields.get("og:title") : fields.get("og:site_name")) || html.match(/<title[^>]*>([^<]{1,1000})</i)?.[1] || fields.get("og:title") || "",
    ).slice(0, product ? 60 : 40),
    description: clean(fields.get("description") || fields.get("og:description") || "").slice(0, 320),
  };
}

export async function readWebsite(value: string, product = false) {
  let url = siteUrl(value.trim());
  const signal = AbortSignal.timeout(8000);
  for (let i = 0; i < 3; i++) {
    const { html, redirect } = await head(url, signal);
    if (redirect) {
      url = siteUrl(new URL(redirect, url).href);
      continue;
    }
    const data = metadata(html, product);
    if (!data.name && !data.description) throw Error();
    return { website: url.href, ...data };
  }
  throw Error();
}
