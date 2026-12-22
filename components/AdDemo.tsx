"use client";

import { useState } from "react";
import { businesses, langs, type BusinessId, type Lang } from "@/lib/samples";
import { Ad } from "./Ad";

function Choice<T extends string | number>({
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
  const [id, setId] = useState<BusinessId>("auto");
  const [goal, setGoal] = useState(0);
  const [lang, setLang] = useState<Lang>("en");
  const business = businesses.find((b) => b.id === id)!;

  return (
    <div className="demo">
      <div className="controls">
        <Choice
          label="Your business"
          options={businesses.map((b) => ({ id: b.id, label: b.type }))}
          value={id}
          onPick={(next) => {
            setId(next);
            setGoal(0);
          }}
        />
        <Choice label="What to promote" options={business.goals.map((g, i) => ({ id: i, label: g.label }))} value={goal} onPick={setGoal} />
        <Choice label="Language" options={langs} value={lang} onPick={setLang} />
      </div>
      <div className="wall">
        <figure>
          <Ad key={`${id}${goal}`} business={business} goal={goal} lang={lang} size="9:16" moving />
          <figcaption>Reel, story or status</figcaption>
        </figure>
        <figure>
          <Ad business={business} goal={goal} lang={lang} size="4:5" />
          <figcaption>Feed post</figcaption>
        </figure>
        <figure>
          <Ad business={business} goal={goal} lang={lang} size="1:1" />
          <figcaption>Square</figcaption>
        </figure>
      </div>
    </div>
  );
}
