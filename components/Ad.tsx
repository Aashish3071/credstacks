import { copy, type Brand, type Goal, type Lang } from "@/lib/samples";
import { Product } from "./Product";

export type Size = "9:16" | "4:5" | "1:1";
export type Layer = "scene" | "product" | "text";
export type Format = Goal | "benefits" | "plain";

const heights: Record<Size, number> = { "9:16": 711, "4:5": 500, "1:1": 400 };
const powder = ["#ff3d8b", "#16b8a6", "#ffd51f", "#7a4be0"];

const benefits: Record<Brand["id"], string[]> = {
  snack: ["Roasted", "80 g pack", "Masala"],
  candle: ["Mogra", "Glass jar", "Hand poured"],
  pet: ["Crunchy", "Resealable", "Small bites"],
};

function Scene({ brand, format, h }: { brand: Brand; format: Format; h: number }) {
  if (format === "plain") return <rect width="400" height={h} fill="#fff" />;
  const floor = h * 0.8;
  return (
    <>
      <rect width="400" height={h} fill={brand.bg} />
      {format === "offer" && (
        <g fill={brand.deep}>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 0L-46-760L46-760Z" transform={`translate(200 ${h * 0.66}) rotate(${i * 30})`} />
          ))}
        </g>
      )}
      {(format === "launch" || format === "benefits") && (
        <>
          <circle cx="200" cy={h * 0.68} r="178" fill={brand.deep} />
          <path d={`M0 ${floor}Q200 ${floor - 34} 400 ${floor}V${h}H0Z`} fill={brand.pop} />
        </>
      )}
      {format === "festival" &&
        powder.map((c, i) => {
          const x = [40, 372, 60, 350][i];
          const y = [h * 0.62, h * 0.58, h * 0.96, h * 0.94][i];
          return (
            <g key={c} fill={c} transform={`translate(${x} ${y}) rotate(${i * 50}) scale(${h > 600 ? 1 : 0.72})`}>
              <path d="M-96-10C-92-70-40-98 6-88C40-116 98-76 88-24C120 14 88 78 38 74C6 106-60 96-68 54C-110 46-112 8-96-10Z" />
              <circle cx="118" cy="-52" r="13" />
              <circle cx="-126" cy="42" r="9" />
              <circle cx="96" cy="86" r="7" />
              <circle cx="-70" cy="-104" r="8" />
            </g>
          );
        })}
    </>
  );
}

function placement(format: Format, size: Size, h: number) {
  const scale = size === "9:16" ? 1.32 : size === "4:5" ? 1.02 : 0.8;
  const x = format === "offer" ? 158 : 200;
  const y = format === "plain" ? h / 2 : h * (size === "9:16" ? 0.63 : 0.665);
  return { x, y, scale: format === "plain" ? (h / 400) * 1.15 : scale };
}

function Words({ brand, format, lang, size, h }: { brand: Brand; format: Format; lang: Lang; size: Size; h: number }) {
  if (format === "plain") return null;
  const [a, b] = copy[brand.id][format === "benefits" ? "launch" : format][lang];
  const tall = size === "9:16";
  const fs = tall ? 47 : 44;
  // Hindi vowel signs sit above and below the line, so it needs more room.
  const step = fs * (lang === "hi" ? 1.18 : 0.98);
  const y0 = tall ? 128 : size === "4:5" ? 92 : 62;
  const at = placement(format, size, h);
  return (
    <>
      <g fill={brand.text} fontWeight="800" fontSize={fs}>
        <text x="28" y={y0}>{a}</text>
        <text x="28" y={y0 + step}>{b}</text>
      </g>
      {tall && <text x="28" y="66" fontSize="22" fontWeight="700" fill={brand.text}>{brand.name}</text>}
      {format === "offer" && (
        <g transform={`translate(316 ${at.y + (size === "1:1" ? 20 : 34)}) rotate(-8)`}>
          <path
            d={Array.from({ length: 28 }, (_, i) => {
              const r = i % 2 ? 62 : 74;
              const t = (i / 28) * Math.PI * 2;
              return `${i ? "L" : "M"}${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`;
            }).join("") + "Z"}
            fill="#fff"
          />
          <text x="0" y="-16" textAnchor="middle" fontSize="20" fontWeight="600" fill="#6b5a5e" textDecoration="line-through">{brand.price}</text>
          <text x="0" y="22" textAnchor="middle" fontSize="40" fontWeight="800" fill="#b3123a">{brand.offer}</text>
        </g>
      )}
      {format === "benefits" &&
        benefits[brand.id].map((t, i) => {
          const y = at.y - 78 * at.scale + i * 74 * at.scale;
          const left = i === 1;
          return (
            <g key={t}>
              <path d={left ? `M100 ${y}H134` : `M300 ${y}H266`} stroke={brand.text} strokeWidth="2.5" />
              <rect x={left ? 8 : 288} y={y - 17} width="104" height="34" rx="17" fill="#fff" />
              <text x={left ? 60 : 340} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="600" fill="#2a1218">{t}</text>
            </g>
          );
        })}
      {(format === "launch" || format === "festival") && (
        <g>
          <rect x="28" y={h - 56} width="86" height="34" rx="17" fill="#fff" />
          <text x="71" y={h - 32} textAnchor="middle" fontSize="20" fontWeight="700" fill="#2a1218">{brand.price}</text>
        </g>
      )}
    </>
  );
}

export function Ad({
  brand,
  format,
  lang = "en",
  size,
  only,
  moving = false,
}: {
  brand: Brand;
  format: Format;
  lang?: Lang;
  size: Size;
  only?: Layer;
  moving?: boolean;
}) {
  const h = heights[size];
  const p = placement(format, size, h);
  const headline = format === "plain" ? "on a white background" : copy[brand.id][format === "benefits" ? "launch" : format][lang].join(" ");
  return (
    <svg className={moving ? "ad moving" : "ad"} viewBox={`0 0 400 ${h}`} role="img" aria-label={`Sample ${size} ad for ${brand.name} ${brand.product}: ${headline}`}>
      {(!only || only === "scene") && <Scene brand={brand} format={format} h={h} />}
      {(!only || only === "product") && (
        <g transform={`translate(${p.x} ${p.y}) scale(${p.scale})`}>
          <g className="ad-product">
            {!only && <ellipse cx="10" cy="124" rx="98" ry="13" fill="#000" opacity=".2" />}
            <Product id={brand.id} />
          </g>
        </g>
      )}
      {(!only || only === "text") && (
        <g className="ad-words">
          <Words brand={brand} format={format} lang={lang} size={size} h={h} />
        </g>
      )}
    </svg>
  );
}
