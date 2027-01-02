"use client";
import {useRef,useState} from "react";
import {prepareVideoUpload} from "@/lib/studio/media";
import {saveBlob} from "@/lib/studio/store";
import {MAX_DURATION,uploadedDoc,uploadIssue,uploadSize} from "@/lib/studio/video-upload";
import {go,useStudio} from "./Studio";
import {SymbolIcon} from "./Symbol";
import {BlobImg} from "./BrandPage";
import {blank} from "./Create";
import {editStyles,type StyleId} from "@/lib/studio/edit-style";

export function VideoUpload(){
  const {add,items,draft}=useStudio();
  const [style,setStyle]=useState<StyleId|"auto"|null>("auto");
  const mine=items.filter(i=>i.kind==="video"&&i.status==="ready"&&i.doc.shots?.length&&!i.doc.importedDemo).slice(0,4);
  // The editor puts the chosen style on, because it may have to listen to the clip for its words first.
  function edit(id:string){draft.current={...(draft.current??blank),editStyle:style};go("edit-"+id);}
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
      edit(item.id);
    }catch(e){setError(e instanceof Error?e.message:"Could not import the video.");}
    finally{lock.current=false;setStatus("");}
  }
  return <section className="editStart" aria-label="Edit a video">
    <div className="editFrom" data-mine={mine.length>0||undefined}>
      <div className="uploadDrop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();choose(Array.from(e.dataTransfer.files));}}>
        <SymbolIcon name="video"/>
        <strong>Drop MP4 clips here</strong><span>1 to 5 clips, up to 50 MB each, 60 seconds in total</span>
        <input ref={input} type="file" accept=".mp4,video/mp4" multiple hidden aria-label="Upload video clips" onChange={e=>{choose(Array.from(e.target.files??[]));e.target.value="";}}/>
        <button type="button" className={files.length?"btn":"btn main"} disabled={!!status} onClick={()=>input.current?.click()}>{files.length?"Choose other videos":"Choose videos"}</button>
      </div>
      {mine.length>0&&<div className="editMine"><h2>Or edit one of your ads</h2>{mine.map(i=><button type="button" key={i.id} disabled={!!status} onClick={()=>edit(i.id)}>
        {i.doc.media?.poster?<BlobImg id={i.doc.media.poster} alt=""/>:<SymbolIcon name="video"/>}<span>{i.name}</span></button>)}</div>}
    </div>
    {!!files.length&&<ul className="uploadFiles">{files.map((f,i)=><li key={i}><span>{f.name}</span><button className="link" type="button" disabled={!!status} aria-label={"Remove "+f.name} onClick={()=>choose(files.filter((_,n)=>n!==i))}>Remove</button></li>)}</ul>}
    {error&&<p role="alert">{error}</p>}
    {!!files.length&&<button type="button" className="btn main uploadOpen" disabled={!!status||!!uploadIssue(files)} onClick={open}>{status||"Open video editor"}</button>}
    <h2>How should we edit it?</h2>
    <p>Auto does it all: we listen, cut the pauses, write the captions and pick a style. You can change anything after.</p>
    <div className="csPicks" role="group" aria-label="Edit style"><button type="button" className="csPick" data-tall aria-pressed={style==="auto"} disabled={!!status} onClick={()=>setStyle("auto")}>
      <span className="csBlank">Auto</span><b>Auto</b>We edit it for you</button>{editStyles.map(s=><button type="button" key={s.id} className="csPick" data-tall aria-pressed={style===s.id} disabled={!!status} onClick={()=>setStyle(s.id)}>
      <img src={"/studio/styles/"+s.id+".jpg"} alt=""/><b>{s.label}</b>{s.use}</button>)}</div>
    <button type="button" className="link" aria-pressed={style===null} disabled={!!status} onClick={()=>setStyle(null)}>{style===null?"✓ No style, I’ll edit it myself":"No style, I’ll edit it myself"}</button>
    <small>Clips are saved privately to your account. Your original files don’t change.</small>
  </section>;
}
