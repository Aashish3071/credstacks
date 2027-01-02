import { chromium } from "playwright";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";

const browser=await chromium.launch({channel:"chrome",args:["--no-sandbox"]});
try{
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
  const page=await context.newPage();
  // This test is entirely local and must never hit a paid API.
  await page.route("**/api/studio/**",r=>r.abort());
  await page.goto("http://localhost:3000/studio");
  await page.getByRole("heading",{name:"Create an ad"}).waitFor();
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Studio must fit "+width);
    await page.getByRole("button",{name:"UGC ad",exact:true}).click();
    await page.getByRole("button",{name:"Static ad",exact:true}).click();
    await page.getByLabel("Aspect ratio").selectOption("9:16");
    await page.getByLabel("Aspect ratio").selectOption("4:5");
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("link",{name:"Edit a video"}).click();
  await page.getByLabel("Upload video clips").setInputFiles(["/tmp/clip-a.mp4","/tmp/clip-b.mp4"]);
  await page.getByRole("button",{name:"Open video editor"}).click();
  await page.getByRole("heading",{name:"Scene 1"}).waitFor({timeout:60000});
  await page.locator("hyperframes-player").waitFor({timeout:60000});
  await page.waitForFunction(()=>document.querySelector("hyperframes-player")?.ready===true,{timeout:60000});
  for(const width of [320,390,430,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Editor must fit "+width);
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("button",{name:"Audio",exact:true}).click();
  await page.getByLabel("Source audio volume").waitFor();
  await page.getByRole("button",{name:"Finish",exact:true}).click();
  await page.getByLabel("Horizontal framing").waitFor();
  await page.getByRole("button",{name:"Scene",exact:true}).click();
  await page.getByRole("button",{name:"Move later"}).click();
  await page.getByLabel("Caption",{exact:true}).fill("Test caption");
  await page.getByLabel("Caption",{exact:true}).press("Tab");
  await page.getByLabel("Trim end (seconds)").fill("1");
  await page.getByLabel("Trim end (seconds)").press("Tab");
  // Split the remaining two-second clip and preserve total length.
  await page.getByRole("button",{name:/1 · Uploaded clip/}).click();
  await page.getByLabel("Quick edit by message").fill("Split at 1 seconds");
  await page.getByRole("button",{name:"Apply edit"}).click();
  await page.getByRole("button",{name:/3 · Uploaded clip/}).waitFor();
  // Exercise local audio commands and restore the level.
  await page.getByLabel("Quick edit by message").fill("Source volume to 50%");
  await page.getByRole("button",{name:"Apply edit"}).click();
  await page.getByLabel("Quick edit by message").fill("Source volume to 100%");
  await page.getByRole("button",{name:"Apply edit"}).click();
  await page.getByRole("button",{name:"Render for export"}).click();
  const download=page.getByRole("link",{name:/Download (MP4|WEBM)/});
  await download.waitFor({timeout:180000});
  const pending=page.waitForEvent("download");await download.click();const saved=await pending;
  await saved.saveAs("/tmp/video-editor-output");
  const probe=spawnSync("ffprobe",["-v","error","-show_streams","-show_format","-of","json","/tmp/video-editor-output"],{encoding:"utf8"});
  assert.equal(probe.status,0,probe.stderr);
  const info=JSON.parse(probe.stdout);
  assert.ok(Math.abs(Number(info.format.duration)-3)<.2,"Trimmed export duration");
  assert.ok(info.streams.some(s=>s.codec_type==="audio"),"Source audio must survive export");
  assert.equal(spawnSync("ffmpeg",["-v","error","-xerror","-i","/tmp/video-editor-output","-f","null","-"]).status,0);
  await page.getByRole("button",{name:"Save copy"}).click();
  await page.waitForURL(/#edit-/);
  await page.getByRole("heading",{name:/Edited/}).waitFor();
  await page.reload();await page.getByRole("heading",{name:/Edited/}).waitFor();
  console.log("Mobile and desktop Studio controls, local MP4 upload, source preview, reorder, caption, trim, export with audio and persisted copy passed.");
}finally{await browser.close();}
