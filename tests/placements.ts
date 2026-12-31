import test from "node:test";
import assert from "node:assert/strict";
import { placements, placementZip, renderPlacement } from "../lib/studio/placements";
import { artworkBounds, newDoc } from "../lib/studio/doc";

test("each placement fits all pixels from portrait, wide and square ads",()=>{
  assert.deepEqual(placements.map(p=>[p.width,p.height]),[[1080,1350],[1080,1920],[1080,1080],[1200,628],[1200,1200],[960,1200]]);
  for(const {width,height} of placements) for(const ratio of [4/5,9/16,1,1200/628]) {
    const b=artworkBounds(width,height,ratio);
    assert.ok(Math.abs(b.w/b.h-ratio)<1e-8);
    assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=width+1e-8&&b.y+b.h<=height+1e-8);
  }
});

test("invalid dimensions and missing media fail before canvas allocation",()=>{
  const doc=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#000000",logo:null,media:{kind:"image",blob:"absent"},name:"",headline:"",detail:"",cta:""});
  const assets={media:null,logo:null};
  for(const width of [0,1.5,NaN,5000]) assert.throws(()=>renderPlacement(doc,assets,"4:5",{...placements[0],width}),/pixels/);
  assert.throws(()=>renderPlacement(doc,assets,"4:5",placements[0]),/unavailable/);
});

test("ZIP preserves PNG bytes and Unicode names and records the entry count", async()=>{
  const name="東京.png";
  const bytes=new Uint8Array([137,80,78,71]);
  const file={name,blob:new Blob([bytes])};
  const data=await (await placementZip([file,{...file,name:"next.png"}])).arrayBuffer();
  const view=new DataView(data);
  assert.equal(view.getUint32(0,true),0x04034b50);
  const n=view.getUint16(26,true);
  assert.equal(new TextDecoder().decode(data.slice(30,30+n)),name);
  assert.deepEqual(new Uint8Array(data,30+n,4),bytes);
  assert.equal(view.getUint16(data.byteLength-12,true),2);
  assert.equal(view.getUint32(view.getUint32(data.byteLength-6,true),true),0x02014b50);
  await assert.rejects(placementZip([]));
});

import { adaptation, linkedSizes } from "../lib/studio/adaptation";
import { readBrief, writePrompt } from "../lib/studio/recipes";
import type { Item } from "../lib/studio/store";

test("AI placement reuses product, logo and original artwork and skips failed sizes",()=>{
  const brief=readBrief({kind:"image",subject:"Candle",goal:"intro",scene:"studio",motion:"reveal",hasPhoto:true,
    complete:{size:"4:5",intent:{style:"Feed only"},logo:true}})!;
  const parent={id:"feed",kind:"image",doc:{logo:null},ask:{brief,photo:"photo",logo:"logo"}} as Item;
  assert.throws(()=>adaptation(parent,"4:5","source"));
  for(const size of ["9:16","1.91:1","1:1"] as const){
    const job=adaptation(parent,size,"source");
    assert.deepEqual([job.from,job.ask?.photo,job.ask?.logo],["source","photo","logo"]);
    const checked=readBrief(job.ask!.brief)!;
    assert.equal(checked.complete?.adaptation,true);
    assert.equal(checked.complete?.size,size);
    assert.match(writePrompt(checked),/all four edges/);
    assert.doesNotMatch(writePrompt(checked),/Feed only/);
    const child={...job,id:"variant",created:1,updated:1} as Item;
    assert.equal(linkedSizes([child],parent).get(size)?.id,"variant");
    assert.equal(linkedSizes([{...child,status:"failed"},{...child,parentId:"other"}],parent).size,0);
  }
});
