import test from "node:test";
import assert from "node:assert/strict";
import {findLogoSpace,readLogoRegions} from "../lib/studio/logo-space";
import {parseVariants,variantRules} from "../lib/studio/variant-plan";
const raster=(w:number,h:number,fn:(x:number,y:number)=>number)=>{
  const data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const i=(y*w+x)*4,v=fn(x,y);data.set([v,v,v,255],i);
  }
  return {w,h,data};
};
test("white logo avoids darker product and chooses clear dark background",()=>{
  const bg=raster(100,100,(x,y)=> x>30&&x<70 ? 0 : x<25&&y<25 ? 35 : 230);
  const mark=raster(12,8,()=>255);
  const result=findLogoSpace(bg,mark,[{x:30,y:0,w:40,h:100}],{x:5,y:5,w:90,h:90})!;
  assert.equal(result.overlap,0);assert.ok(result.x+mark.w<=25);assert.ok(result.readable>.95);
});
test("black logo does not overlap protected headline and CTA",()=>{
  const result=findLogoSpace(raster(100,100,()=>245),raster(14,8,()=>0),[{x:0,y:0,w:100,h:48},{x:0,y:75,w:100,h:25}],{x:5,y:5,w:90,h:90})!;
  assert.equal(result.overlap,0);assert.ok(result.y>=50 && result.y+8<=73);
});
test("crowded artwork returns explicit overlap rather than claiming clearance",()=>{
  const result=findLogoSpace(raster(100,100,()=>250),raster(20,10,()=>0),[{x:0,y:0,w:100,h:100}],{x:5,y:5,w:90,h:90})!;
  assert.ok(result.overlap>0);
});
test("white on white is reported unreadable; bad regions remain unverified",()=>{
  assert.equal(findLogoSpace(raster(100,100,()=>255),raster(12,8,()=>255),null,{x:5,y:5,w:90,h:90})!.readable,0);
  assert.equal(readLogoRegions([[0,0,101,10]]),null);
  assert.equal(readLogoRegions(null),null);
  assert.deepEqual(readLogoRegions([[5,7,20,10]]),[{x:5,y:7,w:20,h:10}]);
});
test("transparent logo has no usable placement",()=>{
  const mark=raster(10,10,()=>0);mark.data.fill(0);
  assert.equal(findLogoSpace(raster(100,100,()=>255),mark,[],{x:5,y:5,w:90,h:90}),null);
});
test("variation planner preserves independent concrete instructions and rejects duplicate pitches",()=>{
  const a={idea:"Morning commute",hook:"Before the rush",composition:"Vertical street scene",typography:"Compact bold text",visualTreatment:"Cool daylight"};
  const b={idea:"Texture study",hook:"Look closer",composition:"Full-bleed macro",typography:"Small editorial type",visualTreatment:"Warm shadow"};
  const directions=parseVariants([a,b],2)!;
  assert.match(directions[0],/Composition: Vertical street scene/);
  assert.doesNotMatch(directions[0],/Look closer/);
  assert.equal(parseVariants([a,a],2),null);
  assert.equal(parseVariants([a,{idea:"missing"}],2),null);
  assert.match(variantRules(2,false),/Do not import past designs/);
  assert.match(variantRules(2,true),/one campaign/);
});
