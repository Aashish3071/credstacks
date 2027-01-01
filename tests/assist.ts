import test from "node:test";
import assert from "node:assert/strict";
import { ASSIST_RULES, ASSIST_LIMIT, assistedPrompt } from "../lib/studio/assist";
import { readIntent } from "../lib/studio/direction";
import { writePrompt, type Brief } from "../lib/studio/recipes";

test("Assist returns an editable prompt without truncating or substituting content",()=>{
  const prompt="Make an Instagram ad for a fictional sneaker brand with sculptural product photography and the headline Move freely.";
  assert.equal(assistedPrompt(JSON.stringify({prompt})),prompt);
  assert.equal(readIntent({style:prompt}).style,prompt);
  assert.throws(()=>assistedPrompt(JSON.stringify({prompt:"x".repeat(ASSIST_LIMIT+1)})));
  assert.throws(()=>assistedPrompt(JSON.stringify({prompt:"  "})));
  assert.throws(()=>assistedPrompt("not JSON"));
  assert.match(ASSIST_RULES,/Do not conduct research/);
  assert.match(ASSIST_RULES,/Do not invent specifications/);
});

test("finished artwork follows the user and keeps logo identity throughout a revision",()=>{
  const brief:Brief={kind:"image",subject:"Sneakers",goal:"intro",scene:"studio",motion:"reveal",business:"",color:"#ffffff",hasPhoto:true,complete:{size:"4:5",logo:true,intent:readIntent({style:"Use brutalist neon typography. No CTA.",accent:"#ff4545"})}};
  const prompt=writePrompt(brief);
  assert.match(prompt,/Image 1 is the actual product/);
  assert.match(prompt,/image 2 as the brand logo/);
  assert.match(prompt,/exact lettering, geometry and proportions/);
  assert.match(prompt,/Use brutalist neon typography. No CTA./);
  assert.match(prompt,/Do not infer an audience/);
  assert.match(prompt,/#ff4545/);
  const revised=writePrompt({...brief,complete:{...brief.complete!,edit:"Change only the headline."}});
  assert.match(revised,/preserve all unrequested copy/);
  assert.match(revised,/Latest request takes priority: Change only the headline/);
});
