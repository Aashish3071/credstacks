"use client";
import {useRef,useState} from "react";
import {prepareVideoUpload} from "@/lib/studio/media";
import {saveBlob} from "@/lib/studio/store";
import {MAX_DURATION,uploadedDoc,uploadIssue,uploadSize} from "@/lib/studio/video-upload";
import {go,useStudio} from "./Studio";
import {SymbolIcon} from "./Symbol";

export function VideoUpload(){
  const {add}=useStudio();
  const input=useRef<HTMLInputElement>(null),lock=useRef(false);
  const [files,setFiles]=useState<File[]>([]),[status,setStatus]=useState(""),[error,setError]=useState("");
  function choose(next:File[]){
    if(lock.current)return;
    setError(next.length?uploadIssue(next):"");setFiles(next);
  }
  async function open(){
    if(lock.current||uploadIssue(files))return;
    lock.current=true;setError("");setStatus("Checking video…");
    try{
      // Validate every clip before storing any of them.
      const prepared=[];
      for(const f of files){
        const header=new Uint8Array(await f.slice(0,12).arrayBuffer());
        if(String.fromCharCode(...header.slice(4,8))!=="ftyp")throw Error("Choose a genuine MP4 file.");
        prepared.push(await prepareVideoUpload(f));
      }
      if(prepared.reduce((n,c)=>n+c.seconds,0)>MAX_DURATION)throw Error("Choose up to 60 seconds of video in total.");
      const clips=[];
      for(const [i,f] of files.entries()){
        setStatus("Saving clip "+(i+1)+" of "+files.length+"…");
        clips.push({blob:await saveBlob(new Blob([f],{type:"video/mp4"})),seconds:prepared[i].seconds});
      }
      const poster=await saveBlob(prepared[0].poster);
      const item=await add({name:files[0].name.replace(/\.mp4$/i,"").slice(0,50),kind:"video",size:uploadSize(prepared[0].width,prepared[0].height),status:"ready",doc:uploadedDoc(clips,poster)});
      go("edit-"+item.id);
    }catch(e){setError(e instanceof Error?e.message:"Could not import the video.");}
    finally{lock.current=false;setStatus("");}
  }
  return <section className="uploadWorkspace" aria-labelledby="uploadTitle">
    <a href="#studio" className="uploadBack">← Studio</a>
    <h1 id="uploadTitle">Edit a video</h1><p>Upload your clips, arrange scenes, trim, add captions and export. No AI credits.</p>
    <div className="uploadDrop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();choose(Array.from(e.dataTransfer.files));}}>
      <SymbolIcon name="video"/>
      <strong>Drop MP4 clips here</strong><span>1–5 clips · up to 50 MB each · 60 seconds total</span>
      <input ref={input} type="file" accept=".mp4,video/mp4" multiple hidden aria-label="Upload video clips" onChange={e=>{choose(Array.from(e.target.files??[]));e.target.value="";}}/>
      <button type="button" className="btn" disabled={!!status} onClick={()=>input.current?.click()}>Choose videos</button>
    </div>
    {!!files.length&&<ul className="uploadFiles">{files.map((f,i)=><li key={i}><span>{f.name}</span><button className="link" type="button" disabled={!!status} aria-label={"Remove "+f.name} onClick={()=>choose(files.filter((_,n)=>n!==i))}>Remove</button></li>)}</ul>}
    {error&&<p role="alert">{error}</p>}
    <button type="button" className="btn main uploadOpen" disabled={!!status||!!uploadIssue(files)} onClick={open}>{status||"Open video editor"}</button>
    <small>Clips are saved privately to your Studio account. Your original files are not modified.</small>
  </section>;
}
