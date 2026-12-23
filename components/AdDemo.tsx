"use client";

import { useState } from "react";
import { businesses, langs, type BusinessId, type Lang } from "@/lib/samples";
import { AdSlider } from "./AdSlider";
import { Ad, type Size } from "./Ad";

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
  const [size, setSize] = useState<Size>("4:5");
  const business = businesses.find((b) => b.id === id)!;

  return (
    <div className="demo">
      <div className="controls">
        <label className="industry">
          Business type
          <select value={id} onChange={event => {
            setId(event.currentTarget.value as BusinessId);
            setGoal(0);
          }}>
            {businesses.map(b => <option key={b.id} value={b.id}>{b.type}</option>)}
          </select>
        </label>
        <Choice label="What to promote" options={business.goals.map((g, i) => ({ id: i, label: g.label }))} value={goal} onPick={setGoal} />
        <Choice label="Language" options={langs} value={lang} onPick={setLang} />
        <Choice<Size> label="Format" options={[
          { id: "4:5", label: "Feed" }, { id: "9:16", label: "Story or reel" }, { id: "1:1", label: "Square" },
        ]} value={size} onPick={setSize} />
      </div>
      <div className="proof">
        <div className="proof-art">
          <Ad key={id + goal + size} business={business} goal={goal} lang={lang} size={size} moving={size === "9:16"} />
        </div>
        <AdSlider value={id} onPick={next => { setId(next); setGoal(0); }} />
      </div>
    </div>
  );
}
