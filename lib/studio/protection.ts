import type { Focus } from "./doc";

// All regions refer to the uncropped generated image, in percentages.
export function readRegions(value:unknown): Focus[] {
  if (!Array.isArray(value)) return [];
  const regions:Focus[]=[];
  for (const box of value.slice(0,6)) {
    if (!Array.isArray(box) || box.length!==4 || !box.every(Number.isFinite)) return [];
    const [x,y,w,h]=box;
    if(x<0 || y<0 || w<1 || h<1 || x+w>100 || y+h>100) return [];
    regions.push({x,y,w,h});
  }
  return regions;
}

export function obstructs(regions:Focus[], image:Focus, frame:Focus, layers:Focus[]) {
  return regions.some(r=>{
    const left=image.x+image.w*r.x/100, top=image.y+image.h*r.y/100;
    const right=left+image.w*r.w/100, bottom=top+image.h*r.h/100;
    if(left<frame.x-.1 || top<frame.y-.1 || right>frame.x+frame.w+.1 || bottom>frame.y+frame.h+.1) return true;
    // Include the backing and breathing room around the visible type.
    return layers.some(b=>b.x<right+2 && b.x+b.w>left-2 && b.y<bottom+2 && b.y+b.h>top-2);
  });
}

// Maximise photographic coverage subject to keeping the *whole* protected
// union in the clear area. Missing bounds mean the entire image is protected.
export function protectedFrame(frame:Focus, regions:Focus[], aspect:number, height:number):Focus {
  const safe=regions.length ? regions : [{x:0,y:0,w:100,h:100}];
  const l=Math.min(...safe.map(r=>r.x))/100, r=Math.max(...safe.map(r=>r.x+r.w))/100;
  const t=Math.min(...safe.map(r=>r.y))/100, b=Math.max(...safe.map(r=>r.y+r.h))/100;
  const w=Math.min(Math.max(100,height*aspect),frame.w/(r-l),frame.h*aspect/(b-t));
  const h=w/aspect;
  const x=Math.max(frame.x-l*w,Math.min((100-w)/2,frame.x+frame.w-r*w));
  const y=Math.max(frame.y-t*h,Math.min((height-h)/2,frame.y+frame.h-b*h));
  return {x,y,w,h};
}
