import test from "node:test";
import assert from "node:assert/strict";
import { fingerprint, rankIdeas, repeats } from "../lib/studio/intelligence";
import { readConcept, planConcepts, spoken, type Concept } from "../lib/studio/story";
import { fitSpeech, talkPrompt, useMotion, phoneLook, clipReview } from "../lib/studio/ugc";
import { estimate } from "../lib/studio/project";
import type { Pack } from "../lib/studio/recipes";

const pack:Pack={subject:"ATTITUDE",detail:"Pear & Amber",photo:"a".repeat(24),adType:"ugc",goal:"intro",lang:"en",clip:false};
const can={voice:true,presenter:true};
function make(n:number) {
  const story=readConcept({title:"Texture test",creator:"Zoe",hook:"Try a little",plot:"Show how a dab spreads.",presenter:"An adult with dark curls and a denim shirt.",
    voice:"female",music:"",delivery:"Quiet",captions:false,cta:"Shop now",
    shots:Array.from({length:n},(_,i)=>({action:"Spread the cream in one slow stroke.",setting:"A stone sink by the window",camera:"Side view with a slow pan",view:i?"in-hand":"application",line:"See the cream spread across the hand.",seconds:6}))},pack,undefined,can);
  assert.ok(story);
  return story;
}
test("3–5 shot UGC plans preserve order, timing, settings and price",()=>{
  for(const count of [3,4,5]){
    const c=make(count);
    assert.equal(c.shots[0].talk,false);
    assert.equal(c.shots[1].talk,true);
    assert.deepEqual(estimate(c,14),{seconds:30,credits:15,missing:1});
    assert.equal(c.creator,"Zoe");
    assert.equal(c.music,"");
    assert.equal(c.captions,false);
    assert.deepEqual(readConcept(c,pack,undefined,can),c);
    assert.deepEqual(fitSpeech(c.shots.map(()=>3),c.shots.map(s=>s.seconds)),c.shots.map(s=>s.seconds));
    assert.ok(!useMotion(c.shots[0]).includes("above the hands"));
    assert.match(talkPrompt(c.shots[1],1,"Hello"),/Side view/);
    assert.doesNotMatch(talkPrompt(c.shots[1],1,"Hello"),/propped on a shelf/);
  }
  assert.throws(()=>fitSpeech([14,14,14]));
});
test("history penalizes repeated cameras, openings and pacing",()=>{
  const a=make(3), b=make(5);
  b.hook="Open the bathroom drawer";
  b.shots[0].line="The tube is on the second shelf.";
  const history=[fingerprint(a)];
  assert.equal(repeats(fingerprint(a),history[0]),true);
  assert.equal(repeats(fingerprint(b),history[0]),false);
  assert.equal(rankIdeas([a,b],history)[0],b);
});
test("the owner can deliberately reuse a previous direction",async()=>{
  const plans:Concept[]=[make(3),make(4),make(5)];
  ["Shelf tour","A fresh start","Texture test"].forEach((title,i)=>{
    plans[i].title=title;
    plans[i].hook=title;
    plans[i].shots[0].line=title+" in the morning.";
  });
  const ask=(reuseStyle:boolean)=>planConcepts(pack,"",{bytes:new ArrayBuffer(1),type:"image/jpeg"},async(rules,question)=>{
    const sent=JSON.parse(question);
    assert.equal(sent.preferences?.history?.length,reuseStyle?1:undefined);
    assert.equal(sent.angles,undefined);
    assert.match(rules,/No automatic research/);
    return JSON.stringify({concepts:plans});
  },can,{description:"",avatar:"",history:[fingerprint(plans[0])],reuseStyle});
  assert.equal((await ask(false)).length,3);
  assert.equal((await ask(true)).length,3);
});
test("failed storyboards do not silently become generic templates",async()=>{
  await assert.rejects(planConcepts({...pack,adType:"video"},"",{bytes:new ArrayBuffer(1),type:"image/jpeg"},async()=>JSON.stringify({concepts:[]})),/usable storyboards/);
});

test("approved visual direction is not replaced by a fixed phone look or shot sequence",()=>{
  const c=make(3);
  c.shots[1].camera="Tripod wide shot, eye level, stationary";
  c.shots[1].light="Controlled softbox lighting";
  const instruction=talkPrompt(c.shots[1],0,"See the cream spread.");
  assert.match(instruction,/Tripod wide shot/);
  assert.match(instruction,/Controlled softbox/);
  assert.doesNotMatch(instruction,/arm's length|propped on a shelf/);
  assert.doesNotMatch(phoneLook,/framing slightly crooked|No studio light/);
  assert.doesNotMatch(clipReview("speaker","hello","hold the tube"),/glossy advert look/);
});

test("creator can describe a visible action in first person without a fixed script voice",()=>{
  assert.equal(spoken("I am applying the cream now.",pack),"I am applying the cream now.");
  assert.equal(spoken("This cures 90 percent of skin problems.",pack),null);
});
