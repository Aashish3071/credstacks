// Serve the pinned Player's runtime from our own origin; no runtime CDN.
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {mkdirSync,copyFileSync} from "node:fs";
const require=createRequire(import.meta.url);
const dist=dirname(require.resolve("@hyperframes/player"));
const dest=join(process.cwd(),"public/vendor/hyperframes");
mkdirSync(dest,{recursive:true});
copyFileSync(join(dist,"hyperframe.runtime.iife.js"),join(dest,"hyperframe.runtime.iife.js"));
copyFileSync(join(dist,"../LICENSE"),join(dest,"LICENSE.txt"));
// The person cut-out behind the video edit styles also runs on the device, from our own origin.
const vision=dirname(require.resolve("@mediapipe/tasks-vision"));
const cutout=join(process.cwd(),"public/vendor/cutout");
for(const file of ["vision_wasm_internal.js","vision_wasm_internal.wasm"])copyFileSync(join(vision,"wasm",file),join(cutout,file));
copyFileSync(join(vision,"LICENSE"),join(cutout,"LICENSE.txt"));
