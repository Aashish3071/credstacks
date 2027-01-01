import { campaignBrief, recentDirections, selectCampaign, place, preferences } from "../lib/studio/variation";
import { assess } from "../lib/studio/review";
import { contrast, layouts } from "../lib/studio/doc";

import { findFault } from "../lib/studio/planner";
import test from "node:test";
import assert from "node:assert/strict";
import { autoRules, copyPolicy, productLink, readIdeas, readIntent, staticSubject } from "../lib/studio/direction";
import { readBrief, writePrompt } from "../lib/studio/recipes";
import { newDoc, plan, type Pen } from "../lib/studio/doc";

const intent = readIntent({objective:"First orders", audience:"Runners", style:"Cut paper", facts:"Pear and amber"});
const ideas = ["Bathroom shelf","Macro texture","Gym bag"].map((scene,i)=>({title:scene,scene,headline:"Hook "+i,scale:9}));
const input = {kind:"image",subject:"ATTITUDE",goal:"intro",scene:"studio",motion:"reveal",hasPhoto:true};

test("three concepts require different scenes and hooks",()=>{
  assert.equal(readIdeas(JSON.stringify({ideas})).length,3);
  assert.deepEqual(readIdeas(JSON.stringify({ideas:[ideas[0],ideas[1],ideas[0]]})),[]);
  assert.deepEqual(readIdeas(JSON.stringify({ideas:ideas.slice(1)})),[]);
});
test("the selected prompt and brief reach the image model, copy stays editable",()=>{
  const brief = readBrief({...input,art:{intent,direction:ideas[2]}});
  assert.ok(brief?.art);
  const prompt = writePrompt(brief);
  for (const part of ["Runners","First orders","Pear and amber","Cut paper","Gym bag","label"]) assert.ok(prompt.includes(part));
  assert.ok(!prompt.includes("Hook 2"));
  assert.equal(brief.art.direction.scale,1.3);
  assert.equal(readBrief({...input,art:{}}),null);
  assert.ok(readBrief(input));
});
test("editable type follows placement in every export size",()=>{
  const doc = newDoc({layout:"overlay",font:"serif",main:"#111111",on:"#ffffff",media:null,logo:null,name:"",headline:"Pear",detail:"",cta:"Shop"});
  const pen = {measureText:(s:string)=>({width:s.length*35})} as unknown as Pen;
  for (const size of ["4:5","9:16","1:1"] as const) {
    doc.art = {position:"top",align:"right",scale:.85};
    const a = plan(pen,doc,size,null);
    doc.art = {position:"bottom",align:"left",scale:1};
    const b = plan(pen,doc,size,null);
    const top = a.boxes.find(x=>x.id==="headline")!;
    const bottom = b.boxes.find(x=>x.id==="headline")!;
    assert.ok(top.y < bottom.y && top.x > bottom.x);
    assert.equal(top.font,"serif");
    assert.ok(a.boxes.some(x=>x.id==="cta"));
  }
});

test("product review rejects a changed label, a changed product and incomplete checks",async()=>{
  const photo = {type:"image/jpeg",bytes:new ArrayBuffer(1)};
  const verdict = {same_subject:true,stray_text:false,extra_hands:false,label_present:true,reference:"ATTITUDE",candidate:"ATTITUDE"};
  const review = (overrides:object) => findFault(photo,photo,async()=>JSON.stringify({...verdict,...overrides}));
  assert.equal(await review({}),"passed");
  assert.equal(await review({candidate:"ATTITVDE"}),"text");
  assert.equal(await review({same_subject:false}),"subject");
  assert.equal(await review({label_present:undefined}),"unchecked");
});

test("static creation accepts listing, photo or prompt independently and rejects an empty brief",()=>{
  assert.equal(staticSubject("  Body Cream  ",null,"",""),"Body Cream");
  assert.equal(staticSubject("","photo-id","",""),"Product in the reference photo");
  assert.equal(staticSubject("",null,"A pear on a marble shelf",""),"A pear on a marble shelf");
  assert.equal(staticSubject("",null,"","Imported listing description"),"Imported listing description");
  assert.equal(staticSubject(" ",null," "," "),"");
});

test("links in a brief are imported before generation",()=>{
  assert.equal(productLink("Show https://store.example/a?size=4&color=red. Use a blue scene"),"https://store.example/a?size=4&color=red");
  assert.equal(productLink("Use a warm afternoon scene"),undefined);
});
test("selected aspect ratio travels to the art prompt and rejects unexpected values",()=>{
  for(const size of ["1:1","4:5","9:16","invalid"]){
    const brief=readBrief({...input,art:{size,intent,direction:ideas[0]}});
    assert.ok(brief?.art);
    assert.ok(writePrompt(brief).includes((size==="invalid"?"4:5":size)+" crop"));
  }
});

test("Instagram auto direction uses a campaign hook with editable type and no forced fade",()=>{
  const subject = "Ace Of Face Foundation Stick";
  const idea = {title:"Swipe",headline:"Swipe. Blend. Go.",support:subject,cta:"",
    scene:"Diagonal foundation stroke and angled stick",position:"top",align:"right",color:"#fff0df",scale:.85};
  assert.match(autoRules,/one entry in ideas/);
  const [d] = readIdeas(JSON.stringify({ideas:[idea]}), true);
  assert.equal(d.support,subject);
  assert.deepEqual(readIdeas(JSON.stringify({ideas:[{...idea,scene:""}]}),true),[]);
  const pen = {measureText:(s:string)=>({width:s.length*35})} as unknown as Pen;
  for(const size of ["4:5","1:1","9:16"] as const){
    const brief = readBrief({...input,subject,art:{size,intent:{style:"Generate an Instagram ad"},direction:d}});
    assert.ok(brief);
    const prompt = writePrompt(brief);
    for(const part of [subject,idea.scene,"Instagram",size,d.color,"top","right"]) assert.ok(prompt.includes(part));
    assert.ok(!prompt.includes(d.headline));
    const doc = newDoc({layout:"overlay",font:d.font,main:d.color,on:"#111111",media:null,logo:null,name:"",headline:d.headline,detail:d.support!,cta:d.cta});
    doc.art = {position:d.position,align:d.align,scale:d.scale,integrated:true};
    const result = plan(pen,doc,size,null);
    assert.deepEqual(result.boxes.map(x=>x.id),["headline","detail"]);
    assert.equal(result.fades.length,0);
    delete doc.art.integrated;
    assert.ok(plan(pen,doc,size,null).fades.length>0);
  }
});
test("omitting the button alone keeps campaign copy",()=>{
  assert.deepEqual(copyPolicy("no CTA"),{clean:false,noButton:true});
  assert.equal(copyPolicy("No text overlays").clean,true);
  assert.equal(copyPolicy("no added text").clean,true);
});

test("the same short brief yields three different directions, placements, fonts and hooks",()=>{
  const input=readIdeas(JSON.stringify({ideas:[
    {title:"Swipe",scene:"Cream macro",headline:"Full coverage. Zero tools."},
    {title:"Portrait",scene:"A woman blending",headline:"Your daily ritual"},
    {title:"Bag",scene:"Red purse overhead",headline:"Pack light"}
  ]}));
  const used:typeof input=[];
  for(let i=0;i<3;i++) used.unshift(selectCampaign(input,used,"Instagram ad")[0]);
  for(const key of ["headline","scene","font"] as const) assert.equal(new Set(used.map(x=>x[key])).size,3);
  assert.equal(new Set(used.map(place)).size,3);
  assert.equal(selectCampaign(input,used,"Instagram ad").length,0);
  assert.equal(preferences("hook in white on red").ink,"#ffffff");
  assert.equal(preferences("black foundation stick").ink,undefined);
});
test("Words and Look keep the button readable even when main and words are white",()=>{
  const doc=newDoc({name:"",headline:"Leave the brushes behind.",detail:"Tell them",cta:"Shop Now",font:"sans",
    layout:"overlay",main:"#ffffff",on:"#ffffff",logo:null,media:null});
  doc.art={position:"top",align:"left",scale:1,integrated:true};
  for(const t of doc.texts) if(t.id==="price"||t.id==="was") t.text=t.id==="price"?"2500":"1999";
  const pen = {measureText:(s:string)=>({width:s.length*30})} as unknown as Pen;
  for(const {id} of layouts) for(const size of ["4:5","9:16","1:1"] as const) {
    const p=plan(pen,{...doc,layout:id},size,null);
    const b=p.boxes.find(b=>b.id==="cta");
    if(id==="overlay") assert.ok(b);
    if(b?.pill) {
      assert.equal(b.lines.join(" "),"Shop Now");
      assert.ok(contrast(b.color,b.pill)>=4.5);
    }
  }
});
test("review measures actual light and dark pixels behind copy",()=>{
  const pen = {measureText:(s:string)=>({width:s.length*30})} as unknown as Pen;
  const doc=newDoc({name:"",headline:"Swipe",detail:"",cta:"",font:"sans",layout:"overlay",main:"#121212",on:"#ffffff",logo:null,media:null});
  const p=plan(pen,doc,"4:5",null);
  const pixels=new Uint8ClampedArray(100*125*4);
  assert.deepEqual(assess(pixels,100,p.boxes,doc.on).protect,[]);
  pixels.fill(250);
  assert.deepEqual(assess(pixels,100,p.boxes,doc.on).protect,["headline"]);
});

test("recent opening phrases lose to new hooks, explicit custom type and placement stay fixed",()=>{
  const base=readIdeas(JSON.stringify({ideas}))[0];
  const recent={...base,headline:"Full coverage. Zero tools.",scene:"Studio"};
  const choice=selectCampaign([
    {...base,headline:"Full coverage. Zero weight.",scene:"Skin"},
    {...base,headline:"Your bag just got lighter.",scene:"Red handbag"}
  ],[recent],"Instagram");
  assert.equal(choice[0].scene,"Red handbag");
  const fixed=selectCampaign([recent],[recent],'Headline: "Full coverage. Zero tools." bottom left sans')[0];
  assert.equal(place(fixed),place(recent));
  assert.equal(fixed.font,recent.font);
});

test("Auto prefers new camera and product use over another reworded packshot",()=>{
  const options=readIdeas(JSON.stringify({ideas:[
    {title:"Hero",headline:"Carry less",scene:"Oblique still life on velvet",treatment:"editorial",camera:"oblique",presentation:"standalone"},
    {title:"Ritual",headline:"A morning shortcut",scene:"Model applying the stick in a mirror",treatment:"demonstration",camera:"eye-level",presentation:"in-use"},
    {title:"Texture",headline:"Feel the finish",scene:"Foundation swatch",treatment:"texture",camera:"macro",presentation:"detail"}
  ]}));
  const old=recentDirections([{...options[0],headline:"Ready",scene:"Diagonal studio packshot",treatment:null,camera:null,presentation:null}]);
  assert.equal(campaignBrief(old).explore.includes("editorial"),false);
  const selected=selectCampaign(options,old,"Generate an Instagram ad")[0];
  assert.equal(selected.presentation,"in-use");
  assert.equal(selectCampaign(options,[selected,...old],"Generate an Instagram ad")[0].camera,"macro");
  const brief=readBrief({...input,art:{direction:selected,intent:{accent:"#e63614"}}});
  assert.ok(brief);
  assert.match(writePrompt(brief),/eye-level/);
  assert.match(writePrompt(brief),/#e63614/);
  assert.equal(recentDirections([{...selected,camera:"invalid"}])[0].camera,undefined);
});

test("model-only sends the product and logo in order without a layout or a second text layer",()=>{
  const complete={size:"4:5",logo:true,intent:{style:"Generate an Instagram ad",facts:"Matte finish"}};
  const input={kind:"image",goal:"intro",scene:"studio",motion:"reveal",subject:"Crayon",hasPhoto:true,complete};
  const brief=readBrief(input)!;
  const prompt=writePrompt(brief);
  assert.match(prompt,/Image 1 is the actual product/);
  assert.match(prompt,/image 2 as the brand logo/);
  assert.match(prompt,/Generate an Instagram ad/);
  assert.doesNotMatch(prompt,/editable|low-detail|footer|no added text/i);
  assert.match(writePrompt(readBrief({...input,hasPhoto:false})!),/image 1 as the brand logo/);
  assert.equal(readBrief({...input,kind:"video"}),null);
  assert.equal(readBrief({...input,complete:{...complete,size:"invalid"}}),null);
  assert.equal(readBrief({...input,art:{direction:{scene:"test"}}}),null);
});

test("model-only uses optional inspiration and buyer context without layout presets",()=>{
  const complete={size:"1:1",logo:false,intent,memory:"prior summary",inspiration:"Product in motion"};
  const brief=readBrief({...input,complete})!;
  const prompt=writePrompt(brief);
  assert.match(prompt,/Product in motion/);
  assert.doesNotMatch(prompt,/prior summary/);
  assert.match(prompt,/Runners/);
  assert.match(prompt,/First orders/);
  assert.match(prompt,/Cut paper/);
  assert.doesNotMatch(prompt,/editable|footer|negative space/i);
  assert.doesNotMatch(writePrompt(readBrief({...input,complete:{...complete,memory:""}})!),/Past creative patterns/);
});

test("model-only edits keep reference roles and prioritize the current instruction",()=>{
  const complete={size:"9:16",logo:true,intent,memory:"old ideas",edit:'Replace “Find Your Shade” with “Shop now”'};
  const prompt=writePrompt(readBrief({...input,complete})!);
  assert.match(prompt,/image 2 as the brand logo/);
  assert.match(prompt,/final image is the current artwork/);
  assert.match(prompt,/Replace “Find Your Shade” with “Shop now”/);
  assert.doesNotMatch(prompt,/old ideas/);
  assert.doesNotMatch(writePrompt(readBrief({...input,complete:{...complete,edit:"  "}})!),/current artwork/);
});

import { fitArtwork, artworkBounds } from "../lib/studio/doc";
test("finished artwork fits all nine size pairs and explicit crops stay editable",()=>{
  const doc=newDoc({layout:"overlay",font:"sans",main:"#fff",on:"#111",logo:null,media:{kind:"image",blob:"a"},name:"",headline:"",detail:"",cta:""});
  doc.fullArtwork=true;
        doc.art={integrated:true,position:"bottom",align:"left",scale:1,regions:[]};
  for(const ratio of [4/5,9/16,1]) for(const height of [1350,1920,1080]){
    const b=artworkBounds(1080,height,ratio);
    assert.ok(b.x>=0 && b.y>=0 && b.x+b.w<=1080 && b.y+b.h<=height);
    assert.ok(Math.abs(b.w/b.h-ratio)<.00001);
  }
  assert.ok(fitArtwork(doc,"9:16"));
  doc.crop["9:16"]={x:0,y:0,zoom:1};
  assert.ok(!fitArtwork(doc,"9:16"));
  doc.fullArtwork=false;
  assert.ok(!fitArtwork(doc,"1:1"));
});

import { draw } from "../lib/studio/draw";
test("feed art keeps all edges in the Story and Square export renderer",()=>{
  const doc=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#111111",logo:null,media:{kind:"image",blob:"feed"},name:"",headline:"",detail:"",cta:""});
  doc.fullArtwork=true;
  doc.art={integrated:true,position:"bottom",align:"left",scale:1,regions:[]};
  const source={} as CanvasImageSource;
  const calls:number[][]=[];
  const ctx=new Proxy({drawImage:(_:unknown,...args:number[])=>calls.push(args),measureText:()=>({width:0})},
    {get:(target,key)=>Reflect.get(target,key)??(()=>{})}) as unknown as Pen;
  for(const size of ["4:5","9:16","1:1"] as const) {
    calls.length=0;
    const result=draw(ctx,1080,doc,size,{media:{source,w:1080,h:1350},logo:null});
    assert.equal(calls.length,1,"Never stretch an edge strip into the margins");
    const full=calls.filter(c=>c.length===4);
    assert.equal(full.length,1);
    const [x,y,w,h]=full[0];
    assert.ok(x>=0 && y>=0 && x+w<=100 && y+h<=result.h);
    assert.ok(Math.abs(w/h-0.8)<0.0001);
    assert.equal(result.warnings.length,0);
  }
});
