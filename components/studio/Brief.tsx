"use client";

import { useState } from "react";
import { BlobImg } from "./BrandPage";
import { useStudio } from "./Studio";

const beats = [
  ["Hook", "Open on the product beside the presenter.", "What should viewers notice first?"],
  ["Demo", "Cut to the product in use. Keep the label visible.", "Describe one feature you can show."],
  ["Close", "Hold on the product and the next step.", "How can someone buy or learn more?"],
];

export function Brief() {
  const { brand } = useStudio();
  const [subject, setSubject] = useState("");
  const [style, setStyle] = useState("Handheld selfie");
  const [language, setLanguage] = useState("English");
  const [lines, setLines] = useState(["", "", ""]);
  const [reference, select] = useState(brand.photos[0]);
  const photo = brand.photos.includes(reference) ? reference : brand.photos[0];
  const shots = beats.map(([label, action], i) => ({
    label, action: i === 0 && style === "Hands only" ? "Bring the product into frame on a clear surface." : action,
    line: lines[i].trim(),
  }));
  function download() {
    const text = [brand.name, subject.trim(), style + " / " + language,
      ...shots.map(s => [s.label, s.action, s.line].join("\n"))].filter(Boolean).join("\n\n");
    const url = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "Credstacks-creator-brief.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return <div className="two">
    <form className="form" onSubmit={e => { e.preventDefault(); download(); }}>
      <h1>Creator brief</h1>
      <p className="lead">Plan a three-shot ad. Download the text before leaving this page. The brief stays here while you work.</p>
      <label className="field"><span>Product</span><input required maxLength={100} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Travel coffee cup" /></label>
      {brand.photos.length > 0 && <fieldset className="field"><legend>Visual reference · preview only</legend>
        <ul className="strip">{brand.photos.map((id,i)=><li key={id}><button type="button" aria-pressed={photo===id} onClick={()=>select(id)}><BlobImg id={id} alt={"Photo "+(i+1)} /></button></li>)}</ul>
      </fieldset>}
      <div className="pair">
        <label className="field"><span>Camera</span><select value={style} onChange={e=>setStyle(e.target.value)}><option>Handheld selfie</option><option>Tripod</option><option>Hands only</option></select></label>
        <label className="field"><span>Script language</span><select value={language} onChange={e=>setLanguage(e.target.value)}><option>English</option><option>Hindi</option><option>Hinglish</option></select></label>
      </div>
      {beats.map(([title,,hint],i)=><label className="field" key={title}><span>0{i+1} / {title}</span>
        <textarea rows={2} maxLength={300} required placeholder={hint} value={lines[i]} onChange={e=>setLines(lines.map((v,n)=>n===i?e.target.value:v))} />
      </label>)}
      <div className="finish"><button className="btn main" disabled={!subject.trim() || shots.some(s=>!s.line)}>Download brief</button><p>Text only · No credits used</p></div>
    </form>
    <aside className="show script">
      <h2>{subject.trim() || "Shot list"}</h2>
      <p>{style} · {language}</p>
      {photo ? <BlobImg id={photo} alt="Selected product" /> : <a className="more" href="#brand">Add photos in Brand kit</a>}
      {shots.map(s=><div key={s.label}><b>{s.label}</b><p>{s.action}</p>{s.line && <blockquote>{s.line}</blockquote>}</div>)}
      <p>Write your own lines in the selected language. Automated translation and presenter video generation are planned.</p>
    </aside>
  </div>;
}
