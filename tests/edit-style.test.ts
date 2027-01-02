import test from "node:test";
import assert from "node:assert/strict";
import {beatAt,beatsOf,editStyles,setEditStyle,strongest,withSpokenWords} from "../lib/studio/edit-style";
import {uploadedDoc} from "../lib/studio/video-upload";
import {shotCaption,splitShot,editCommand} from "../lib/studio/video-edit";
import {captionAt} from "../lib/studio/doc";
const clip=(seconds=8)=>uploadedDoc([{blob:"clip",seconds}],"poster") as import("../lib/studio/doc").Doc;
const heard="My skin felt dry every winter. Then I tried this clay mask".split(" ").map((text,i)=>({text,start:.2+i*.4,end:.5+i*.4}));
test("a style is an undoable option on the video and leaves the clips alone",()=>{
  const doc=clip();
  const styled=setEditStyle(doc,"billboard","#ff0000");
  assert.deepEqual(styled.editStyle,{id:"billboard",accent:"#ff0000"});
  assert.equal(styled.shots,doc.shots);
  assert.equal(doc.editStyle,undefined);
  assert.equal(setEditStyle(styled,null).editStyle,undefined);
  assert.equal(setEditStyle(doc,"unknown" as never),doc);
  assert.deepEqual(setEditStyle(doc,"gold","red;}").editStyle,{id:"gold"});
  assert.equal(new Set(editStyles.map(s=>s.id)).size,9);
});
test("the big word carries the meaning",()=>{
  assert.equal(strongest(["this","is","the","mask"]),3);
  assert.equal(strongest(["get","50%","off","everything"]),1);
  assert.equal(strongest(["मेरी","त्वचा","को","है"]),1);
});
test("speech becomes captions with the time each word is heard",()=>{
  const doc=withSpokenWords(clip(),heard);
  const shot=doc.shots![0];
  assert.equal(shot.words,heard.map(w=>w.text).join(" "));
  assert.equal(captionAt(shot,.3),"My skin felt dry");
  assert.equal(captionAt(shot,7.5),"");
  const beats=beatsOf(shot);
  assert.ok(beats.every((b,i)=>b.until>b.at&&b.words.length<=5&&(!i||b.at===beats[i-1].until)));
  for(const w of heard){const b=beats.flatMap(b=>b.words).find(x=>x.text===w.text)!;assert.ok(Math.abs(b.start-w.start)<.35,w.text);}
  assert.deepEqual(beats.map(b=>b.words.map(w=>w.text).join(" ")),["My skin felt dry","every winter.","Then I tried this","clay mask"]);
  assert.equal(beatAt(beats,0),null);
  assert.equal(beatAt(beats,.3)!.index,0);
});
test("speech is shared out between scenes, and a silent scene keeps its own caption",()=>{
  const two=shotCaption(splitShot(clip(),0,2.6),1,"Typed");
  const doc=withSpokenWords(two,heard.slice(0,6));
  assert.equal(doc.shots![0].words,"My skin felt dry every winter.");
  assert.equal(doc.shots![1].words,"Typed");
});
test("typed captions without speech still play across the scene",()=>{
  const shot=shotCaption(clip(6),0,"One two three four five six seven").shots![0];
  const beats=beatsOf(shot);
  assert.ok(beats.length>=2);
  assert.ok(beats[0].at<.3&&beats.at(-1)!.until===6);
  assert.deepEqual(beatsOf({...shot,words:"  "}),[]);
});
test("fixing one heard word keeps the timing, and splitting shares the words",()=>{
  const doc=withSpokenWords(clip(),heard);
  const fixed=shotCaption(doc,0,doc.shots![0].words.replace("clay","Mitti"));
  assert.equal(fixed.shots![0].line,fixed.shots![0].words);
  assert.deepEqual(fixed.shots![0].cues!.map(c=>c.at),doc.shots![0].cues!.map(c=>c.at));
  const both=editCommand(fixed,0,"Split at 2.5 seconds").doc.shots!;
  assert.equal(both.map(s=>s.words).join(" "),fixed.shots![0].words);
  assert.ok(both[1].cues![0].at>=0&&both[1].cues![0].at<.5);
  // A longer correction can't be matched word for word, so it is spread over the scene.
  assert.notEqual(shotCaption(doc,0,"Something else entirely").shots![0].line,"Something else entirely");
});
