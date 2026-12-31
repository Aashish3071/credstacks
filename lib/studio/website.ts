import sharp from "sharp";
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

export function siteUrl(value: string, query = false) {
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
  if (!query) url.search = "";
  return url;
}

// Pin each TLS connection to a checked public IPv4 address. No cookies or credentials.
async function head(url: URL, signal: AbortSignal, image = false, product = false): Promise<{ html: string; bytes?: Buffer; redirect?: string }> {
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
        headers: { Accept: image ? "image/jpeg,image/png,image/webp" : "text/html", "Accept-Encoding": "identity", "User-Agent": "CredstacksBrand/1.0" },
      },
      (response) => {
        const { statusCode: status, headers } = response;
        response.on("error", reject);
        if (status && [301, 302, 303, 307, 308].includes(status) && headers.location) {
          resolve({ html: "", redirect: headers.location });
          response.destroy();
          return;
        }
        if (status !== 200 || !(image ? /^image\/(jpeg|png|webp)\b/i : /^text\/html\b/i).test(headers["content-type"] ?? "")) {
          reject(Error());
          response.destroy();
          return;
        }
        if (image) {
          let length = 0;
          const parts: Buffer[] = [];
          response.on("data", (part: Buffer) => {
            length += part.length;
            if (length > 4_000_000) {
              reject(Error());
              response.destroy();
            } else parts.push(part);
          });
          response.on("end", () => resolve({ html: "", bytes: Buffer.concat(parts) }));
          return;
        }
        const limit = product ? 1500000 : 262144;
        let html = "";
        response.setEncoding("utf8");
        response.on("data", (part: string) => {
          html += part;
          if (html.length >= limit || (!product && /<\/head>/i.test(part))) {
            resolve({ html: html.slice(0, limit) });
            response.destroy();
          }
        });
        response.on("end", () => resolve({ html }));
      },
    );
    request.on("error", reject);
  });
}

// Read a single Product, never a recommendation list or a rendered script.
function structuredProduct(html: string, variant?:string) {
  for (const tag of html.split(/<script\b/i).slice(1, 81)) {
    const start = tag.indexOf(">");
    if (start < 0 || !/application\/ld\+json/i.test(tag.slice(0, start))) continue;
    try {
      const root = JSON.parse(tag.slice(start + 1).split(/<\/script>/i, 1)[0]);
      const nodes = Array.isArray(root) ? root : Array.isArray(root?.["@graph"]) ? root["@graph"] : [root];
      type Node = Record<string, unknown>;
      const objects: Node[] = nodes.filter((n: unknown) => n && typeof n === "object");
      const ids = new Map(objects.filter(n => typeof n["@id"] === "string").map(n => [n["@id"], n]));
      const resolve = (n: Node) => ids.get(n?.["@id"]) ?? n;
      const product = (n: Node) => [n?.["@type"]].flat().some(t =>
        typeof t === "string" && /^(?:https?:\/\/schema\.org\/)?Product$/i.test(t));
      // Prefer an explicit primary entity. Do not traverse recommendation arrays.
      const primary = objects.map(n => resolve(n.mainEntity as Node)).filter(product);
      const results = primary.length ? primary : objects.filter(product);
      if (!results.length && variant) {
        const groups=objects.filter(n=>n["@type"]==="ProductGroup");
        if(groups.length===1) results.push(groups[0]);
      }
      if (results.length !== 1) continue;
      const parent = results[0];
      // A generic page title can cover many sizes or scents. Only attach a variant
      // when the page explicitly links that exact variant ID to a named product.
      const options = [parent.hasVariant].flat().map(entry=>resolve(entry as Node)).filter(product);
      const selected = variant && options.find(entry=>{
        if(typeof entry.url!=="string") return false;
        try { return new URL(entry.url,"https://store.invalid").searchParams.get("variant")===variant; }
        catch { return false; }
      });
      const data = selected ? {...parent,...selected} : parent;
      const image = [data.image].flat().map(entry => {
        if (typeof entry === "string") return entry;
        if (!entry || typeof entry !== "object") return undefined;
        const obj = resolve(entry as Node);
        return obj?.contentUrl || obj?.url;
      }).find(value => typeof value === "string" && value.trim());
      return {
        name: typeof data.name === "string" ? data.name : "",
        image: typeof image === "string" ? image : "",
        description: typeof data.description === "string" ? data.description : "",
      };
    } catch { /* Malformed or truncated markup. Try the next block. */ }
  }
}

// Read only the identified primary listing. Do not execute storefront scripts.
function visibleListing(html:string) {
  const title = html.match(/<(?:span|h1)\b[^>]{0,1024}\bid=["']productTitle["'][^>]{0,1024}>([\s\S]{1,2000}?)<\/(?:span|h1)>/i)?.[1];
  const image = html.match(/<img\b[^>]{0,8192}\bid=["'](?:landingImage|imgBlkFront)["'][^>]{0,8192}>/i)?.[0];
  return {
    name:title?.replace(/<[^>]+>/g," ").trim(),
    image:image?.match(/\sdata-old-hires=["']([^"']+)["']/i)?.[1] || image?.match(/\ssrc=["']([^"']+)["']/i)?.[1]
  };
}

export function productUrl(value:string) {
  const url=siteUrl(value,true);
  const asin=url.pathname.match(/\/(?:dp|gp\/product)\/([a-z0-9]{10})(?:\/|$)/i);
  if (asin && /(^|\.)amazon\.(com|in|ae|co\.uk|ca|de|com\.au)$/i.test(url.hostname)) {
    url.pathname="/dp/"+asin[1];
    url.search="";
  }
  return url;
}

export function metadata(html: string, product = false, candidates?: Set<string>, variant?: string) {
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
      .replace(/&nbsp;/gi, " ")
      .replace(/&#(x[0-9a-f]{1,6}|[0-9]{1,7});/gi, (_,n:string)=>{
        const code=Number(n.toLowerCase().replace(/^x/,"0x"));
        return code>31 && code<=0x10ffff ? String.fromCodePoint(code) : "";
      })
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
  const listing = product ? structuredProduct(html,variant) : undefined;
  const visible = product ? visibleListing(html) : undefined;
  const sources = product ? [listing?.image,visible?.image,fields.get("og:image:secure_url"),fields.get("og:image"),fields.get("og:image:url"),fields.get("twitter:image"),fields.get("twitter:image:src")]
    .map(src=>clean(src??"")).filter(Boolean) : [];
  for(const src of sources) candidates?.add(src);
  const image=sources[0];
  const excerpt=(text:string,limit:number)=>{
    if(text.length<=limit) return text;
    const prefix=text.slice(0,limit);
    const end=Math.max(prefix.lastIndexOf(". "),prefix.lastIndexOf("! "),prefix.lastIndexOf("? "));
    if(end>=limit*.5) return prefix.slice(0,end+1);
    return prefix.replace(/\s+\S*$/,"").trim();
  };
  return {
    ...(image && { image }),
    name: excerpt(clean(
      (product ? listing?.name || visible?.name || fields.get("og:title") || fields.get("twitter:title") : fields.get("og:site_name")) || html.match(/<title[^>]*>([^<]{1,1000})</i)?.[1] || fields.get("og:title") || "",
    ), product ? 60 : 40),
    description: excerpt(clean((listing?.description || fields.get("og:description") || fields.get("description") || fields.get("twitter:description") || "").replace(/<[^>]{1,512}>/g, " ")), product ? 300 : 320),
  };
}

async function listingPhoto(link: string, page: URL, signal: AbortSignal) {
  let url = siteUrl(new URL(link, page).href, true);
  for (let i = 0; i < 3; i++) {
    const { redirect, bytes } = await head(url, signal, true);
    if (redirect) {
      url = siteUrl(new URL(redirect, url).href, true);
      continue;
    }
    if (!bytes) break;
    const input = sharp(bytes, { limitInputPixels: 20_000_000 });
    const { format, width, height } = await input.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "") || Math.min(width || 0, height || 0) < 240) break;
    const photo = await input.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fff" }).jpeg({ quality: 94 }).toBuffer();
    if (photo.length <= 3_000_000) return "data:image/jpeg;base64," + photo.toString("base64");
    break;
  }
}

export async function readWebsite(value: string, product = false) {
  let url = product ? productUrl(value.trim()) : siteUrl(value.trim());
  const signal = AbortSignal.timeout(8000);
  for (let i = 0; i < 3; i++) {
    const { html, redirect } = await head(url, signal, false, product);
    if (redirect) {
      url = siteUrl(new URL(redirect, url).href, product);
      continue;
    }
    const candidates=new Set<string>();
    const data = metadata(html, product,candidates,url.searchParams.get("variant") ?? undefined);
    if (!data.name && !data.description) throw Error();
    if (product && (/^(robot check|access denied|just a moment|captcha|verify you are human|sign in|amazon[.]com$)/i.test(data.name) ||
      /<form[^>]{0,1024}validateCaptcha/i.test(html))) throw Error();
    const { image, ...fields } = data;
    let photoData:string|undefined;
    if (product) {
      for (const src of Array.from(candidates).slice(0,3)) {
        if (!src || signal.aborted) continue;
        photoData=await listingPhoto(src,url,signal).catch(()=>undefined);
        if(photoData) break;
      }
    }
    url.search = "";
    return { website: url.href, ...fields, ...(photoData && { photoData }) };
  }
  throw Error();
}
