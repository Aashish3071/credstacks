import test from "node:test";
import assert from "node:assert/strict";
import { findFault } from "../lib/studio/planner";
import { type Pen, newDoc, plan, coverOf } from "../lib/studio/doc";
import { protectedFrame, readRegions, obstructs } from "../lib/studio/protection";
import { readRevision, revisedDoc } from "../lib/studio/refinement";

import { claimRisks } from "../lib/studio/direction";
import { logoContrast } from "../lib/studio/review";
import { selectCampaign } from "../lib/studio/variation";
const pen={measureText:(s:string)=>({width:s.length*32})} as unknown as Pen;
const sample=()=>newDoc({name:"",headline:"Feels like nothing on.",detail:"Foundation stick",cta:"Shop now",
  layout:"overlay",main:"#ffffff",on:"#161616",font:"sans",logo:null,media:{kind:"image",blob:"original"}});

test("a single photo check reports label status and product and face bounds",async()=>{
  const photo={type:"image/jpeg",bytes:new ArrayBuffer(2)};
  let n=0,found:unknown;
  const verdict=await findFault(photo,photo,async rules=>{
    n++;
    assert.match(rules,/SECOND image/);
    return JSON.stringify({same_subject:true,same_shade:true,brand_match:true,same_packaging:true,extra_hands:false,stray_text:false,label_present:true,reference:"SUGAR",candidate:"SUGAR",regions:[[42,12,21,66],[65,8,30,30]]});
  },v=>found=readRegions(v));
  assert.equal(verdict,"passed");
  assert.equal(n,1);
  assert.deepEqual(found,[{x:42,y:12,w:21,h:66},{x:65,y:8,w:30,h:30}]);
  for(const bad of [[[20,20,92,40]],[[2,"8",7,4]],[[0,0,0,1]],null]) assert.deepEqual(readRegions(bad),[]);
});

test("a brush, logo or face under any layer, including a button, is protected",()=>{
  const f={x:0,y:0,w:100,h:125};
  const r=readRegions([[42,12,21,66],[65,8,30,30]]);
  assert.equal(obstructs(r,f,f,[{x:5,y:1,w:20,h:8}]),false);
  assert.ok(obstructs(r,f,f,[{x:54,y:94,w:15,h:10}]));
  assert.ok(obstructs(r,f,f,[{x:70,y:12,w:15,h:10}]));
  assert.ok(obstructs(r,coverOf(f,.4,undefined,undefined),f,[]));
});

test("unsafe or unknown product position reserves a separate photo in every crop",()=>{
  for(const size of ["1:1","4:5","9:16"] as const) for(const regions of [[],readRegions([[39,2,22,96]])]) {
    const doc=sample();
    doc.art={integrated:true,guard:true,align:"center",position:"bottom",scale:1,regions};
    const p=plan(pen,doc,size,null,2/3);
    assert.ok(p.separatePhoto);
    assert.ok(p.boxes.every(b=>b.y>p.photo.y+p.photo.h));
    assert.ok(p.boxes.some(b=>b.id==="cta"));
    doc.art.guard=false;
    const manual=plan(pen,doc,size,null,2/3);
    assert.ok(!manual.separatePhoto && manual.warnings.some(x=>x.includes("product")));
  }
});

test("clear overlay stays full bleed and legacy designs do not move",()=>{
  const doc=sample();
  doc.art={integrated:true,guard:true,align:"left",position:"top",scale:.8,regions:readRegions([[35,65,32,17]])};
  assert.equal(plan(pen,doc,"4:5",null,.8).separatePhoto,false);
  delete doc.art.regions;
  assert.equal(plan(pen,doc,"4:5",null,.8).separatePhoto,false);
});

test("refinement preserves the original, prices and offer and separates visual and copy paths",()=>{
  const doc=sample();
  doc.texts.find(x=>x.role==="price")!.text="1999";
  const before=JSON.stringify(doc);
  for(const visual of [false,true]){
    const r=readRevision(JSON.stringify({title:"Swipe",scene:"Portrait",headline:"Swipe once",support:"",cta:"",visual,regions:[[10,20,30,40]]}));
    assert.ok(r);
    const next=revisedDoc(doc,r);
    assert.equal(next.media?.blob,visual?undefined:"original");
    assert.equal(next.art?.regions?.length,visual?undefined:1);
    assert.equal(next.texts.find(t=>t.role==="price")?.text,"1999");
    assert.equal(next.texts.find(t=>t.role==="headline")?.text,"Swipe once");
    assert.equal(next.texts.find(t=>t.role==="cta")?.text,"");
    assert.equal(JSON.stringify(doc),before);
  }
  for(const bad of ["bad","{}",'{"visual":"false"}']) assert.equal(readRevision(bad),null);
});

test("an optional logo can match the CTA without recolouring the asset or masking the pack",()=>{
  const doc=sample();
  doc.logo="source-logo";
  doc.logoColor="#c02056";
  doc.blendLogo=true;
  doc.art={integrated:true,guard:true,align:"left",position:"top",scale:.8,regions:readRegions([[0,0,100,100]])};
  for(const size of ["4:5","1:1","9:16"] as const) {
    const p=plan(pen,doc,size,3,.8);
    assert.ok(p.logo && p.separatePhoto);
    assert.ok(p.logo.y+p.logo.h<=p.photo.y);
    assert.equal(p.boxes.find(b=>b.id==="cta")?.pill,doc.logoColor);
  }
  doc.blendLogo=false;
  assert.notEqual(plan(pen,doc,"4:5",3,.8).boxes.find(b=>b.id==="cta")?.pill,doc.logoColor);
  assert.equal(doc.logo,"source-logo");
});


test("claims keep the supplied qualification and amount",()=>{
  assert.deepEqual(claimRisks("Zero chipping. 24h. 50% off.","Chip resistant. 12h. 15% off."),["zero chipping","24h","50% off"]);
  assert.deepEqual(claimRisks("Vegan. 15% off.","Vegan formula, 15% off."),[]);
  assert.deepEqual(claimRisks("100% vegan","100% cotton, vegan"),["100% vegan"]);
});

test("white logo on pale photography calls for a dark backing, transparent padding is ignored",()=>{
  const box=plan(pen,{...sample(),logo:"mark"},"4:5",2).logo!;
  const white=new Uint8ClampedArray(100*125*4).fill(255);
  const mark=new Uint8ClampedArray([255,255,255,255,0,0,0,0,0,0,0,0,0,0,0,0]);
  assert.deepEqual(logoContrast(mark,2,box,white,100),{fraction:1,backing:"#111111"});
  assert.equal(logoContrast(mark,2,box,white.fill(0),100).fraction,0);
});

test("protected crops maximise bleed without losing faces or packaging",()=>{
  const frame={x:0,y:42,w:100,h:83};
  const regions=readRegions([[4,12,42,60],[65,30,33,50]]);
  for(const shape of [.55,.8,1.5]) {
    const image=protectedFrame(frame,regions,shape,125);
    assert.equal(obstructs(regions,image,frame,[]),false);
    assert.ok(Math.abs(image.w/image.h-shape)<.001);
    assert.ok(image.w>=Math.min(100,83*shape)-.001);
    assert.equal(obstructs([{x:0,y:0,w:100,h:100}],protectedFrame(frame,[],shape,125),frame,[]),false);
  }
});

test("changed shade, packaging or brand fails even if the label text matches",async()=>{
  const photo={type:"image/jpeg",bytes:new ArrayBuffer(2)};
  for(const key of ["same_shade","same_packaging","brand_match"]) {
    const run=(flag:boolean|null)=>findFault(photo,photo,async()=>JSON.stringify({
      same_subject:true,same_packaging:true,same_shade:true,brand_match:true,extra_hands:false,stray_text:false,
      label_present:true,reference:"SUGAR",candidate:"SUGAR",[key]:flag
    }),()=>{});
    assert.equal(await run(false),"subject");
    assert.equal(await run(null),"unchecked");
  }
});

test("product-specific hook wins over interchangeable fragments and copy edits retain art",()=>{
  const revision=readRevision(JSON.stringify({title:"Detail",scene:"Brushing on the train",headline:"A brush inside your foundation",support:"",cta:"",visual:false,copyOnly:true,review:"Keep the shot."}))!;
  const d=revision.direction;
  assert.equal(selectCampaign([{...d,headline:"Power moves. Big energy.",scene:"Still life"},d],[],"")[0].headline,d.headline);
  const doc=sample();
  doc.logo="mark";
  doc.art={position:"bottom",align:"right",scale:.8,logoGrouped:true};
  const edited=revisedDoc(doc,revision);
  assert.equal(edited.art,doc.art);
  assert.equal(edited.logo,doc.logo);
  assert.equal(edited.crop,doc.crop);
  assert.equal(edited.media,doc.media);
  assert.equal(edited.texts.find(t=>t.role==="headline")?.text,d.headline);
});
