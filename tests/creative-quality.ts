import test from "node:test";
import assert from "node:assert/strict";
import {readBrief,writePrompt} from "../lib/studio/recipes";
import {newDoc} from "../lib/studio/doc";
import {adaptation} from "../lib/studio/adaptation";
import type {Item} from "../lib/studio/store";

const source={kind:"image",subject:"Coffee on the go",goal:"intro",scene:"studio",motion:"reveal",business:"",color:"#ffffff",hasPhoto:false,
  complete:{size:"4:5",logo:false,exactLogo:true,intent:{style:"Coffee on the go",accent:"#abcdef"}}};
test("revision avoids conflicting instructions from the original prompt",()=>{
  const prompt=writePrompt(readBrief({...source,complete:{...source.complete,edit:"Replace headline with Beat the queue."}})!);
  assert.match(prompt,/Beat the queue/);
  assert.doesNotMatch(prompt,/Coffee on the go/);
  assert.match(prompt,/across lines/);
});
test("original logo stays outside model artwork on native adaptations",()=>{
  const brief=readBrief(source)!;
  const doc=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#111111",logo:"mark",media:null,name:"",headline:"",detail:"",cta:""});
  const item:Item={id:"id",name:"KOPA",kind:"image",status:"ready",created:1,updated:1,size:"4:5",doc,ask:{brief,photo:null}};
  for(const target of ["9:16","1.91:1","1:1"] as const) {
    const next=adaptation(item,target,"snapshot");
    assert.equal(next.doc.logo,"mark");
    assert.equal(next.ask?.logo,undefined);
    assert.equal(next.ask?.brief.complete?.exactLogo,true);
    assert.match(writePrompt(next.ask!.brief),/place the original logo separately/);
    assert.match(writePrompt(next.ask!.brief),/#abcdef/);
  }
});
