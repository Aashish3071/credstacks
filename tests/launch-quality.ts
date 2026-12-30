import assert from "node:assert/strict";
import test from "node:test";
import { metadata, productUrl } from "../lib/studio/website";
import { speechIssue, exportIssue } from "../lib/studio/quality";
import { voicePresent, clipIssue } from "../lib/studio/ugc";
import { readPack } from "../lib/studio/recipes";

test("Amazon primary image and name, social fallback, canonical link and Shopify variants",()=>{
  const images=new Set<string>();
  const data=metadata('<meta property="og:image" content="/social.jpg"><span id="productTitle">ATTITUDE Pear &#38; Amber</span><img id="landingImage" src="thumb" data-old-hires="/tube.jpg">',true,images);
  assert.equal(data.name,"ATTITUDE Pear & Amber");
  assert.deepEqual([...images],["/tube.jpg","/social.jpg"]);
  assert.equal(productUrl("www.amazon.com/name/dp/B09JZXHJM7/ref=abc?tag=aff").href,"https://www.amazon.com/dp/B09JZXHJM7");
  assert.equal(productUrl("store.example.com/products/cream?variant=2").search,"?variant=2");
  assert.throws(()=>productUrl("http://localhost/"));
  assert.equal(readPack({adType:"ugc",subject:"Body cream",detail:"A".repeat(299),lang:"en",photo:"test",goal:"intro"})?.detail.length,299);
});
test("false positives cannot override a changed label on a talking presenter",()=>{
  const answer={naturalMovement:true,samePerson:true,noAddedText:true,sameProduct:true,realInteraction:true,naturalGrip:true,looksReal:true,allTextMatches:true,maxHands:2,lipSync:true,continuousSpeech:true,saysLine:true,naturalHands:true,labelPresent:true,reference:"ATTITUDE",labels:["ATTITUDE","ATT1TUDE","ATTITUDE"]};
  for(const view of ["in-hand","speaker"] as const) assert.match(clipIssue(JSON.stringify(answer),view)!,/label/);
});
test("verify words, final word, timing, silence and dropouts",()=>{
  const line="See the cream.";
  const transcript=["see","the","cream"].map((text,i)=>({text,start:i*.4,end:(i+1)*.4}));
  assert.equal(speechIssue(line,transcript,2),null);
  assert.ok(speechIssue(line,transcript.slice(0,2),2));
  assert.ok(speechIssue(line,[],2));
  assert.ok(speechIssue(line,transcript,0.8));
  assert.ok(speechIssue(line,[...transcript.slice(0,2),{text:"cream",start:3,end:4}],5));
  assert.equal(voicePresent(new Float32Array(6000).fill(.1,0,500),1000),false);
  assert.equal(speechIssue("यह क्रीम है",[{text:"यह क्रीम है",start:0,end:1.4}],2),null);
});
test("reject short or silent final files and allow frame rounding",()=>{
  assert.ok(exportIssue(30,27,true,true));
  assert.ok(exportIssue(30,30,true,false));
  assert.equal(exportIssue(30,29.98,true,true),null);
});

import { loadMedia } from "../lib/studio/quality";

test("matched product variants override generic images without selecting a sibling",()=>{
  const html='<script type="application/ld+json">'+JSON.stringify({"@type":"ProductGroup",name:"Body cream",hasVariant:[
    {"@type":"Product",name:"Unscented",url:"/cream?variant=1",image:"plain.jpg"},
    {"@type":"Product",name:"Pear & Amber",url:"/cream?variant=2",image:"pear.jpg"}
  ]})+'</script>';
  assert.equal(metadata(html,true,undefined,"2").image,"pear.jpg");
  assert.equal(metadata(html,true,undefined,"3").image,undefined);
});

test("retry an interrupted media read once, without regenerating",async()=>{
  let count=0;
  const data=await loadMedia(async()=>{if(!count++) throw Error("network");return "original";});
  assert.equal(data,"original");
  assert.equal(count,2);
  let missing=0;
  await assert.rejects(loadMedia(async()=>{missing++;throw Error("missing");}));
  assert.equal(missing,2);
});
