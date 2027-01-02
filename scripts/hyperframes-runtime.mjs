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
