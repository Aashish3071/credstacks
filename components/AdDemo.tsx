"use client";

import { useState } from "react";
import { brands, goals, langs, type BrandId, type Goal, type Lang } from "@/lib/samples";
import { Ad } from "./Ad";

function Choice<T extends string>({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onPick: (id: T) => void;
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdDemo() {
  const [brandId, setBrand] = useState<BrandId>("snack");
  const [goal, setGoal] = useState<Goal>("offer");
  const [lang, setLang] = useState<Lang>("en");
  const brand = brands.find((b) => b.id === brandId)!;

  return (
    <div className="demo">
      <div className="controls">
        <Choice label="Product" options={brands.map((b) => ({ id: b.id, label: b.product }))} value={brandId} onPick={setBrand} />
        <Choice label="Goal" options={goals} value={goal} onPick={setGoal} />
        <Choice label="Language" options={langs} value={lang} onPick={setLang} />
      </div>
      <div className="wall">
        <figure className="tall">
          <Ad key={`${brandId}${goal}${lang}`} brand={brand} format={goal} lang={lang} size="9:16" moving />
          <figcaption>Reel or story, 9:16 video</figcaption>
        </figure>
        <figure>
          <Ad brand={brand} format={goal} lang={lang} size="4:5" />
          <figcaption>Feed, 4:5</figcaption>
        </figure>
        <figure>
          <Ad brand={brand} format={goal} lang={lang} size="1:1" />
          <figcaption>Square, 1:1</figcaption>
        </figure>
      </div>
      <p className="note">Drawn samples for made-up brands, not output from the finished product.</p>
    </div>
  );
}
