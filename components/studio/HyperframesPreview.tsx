"use client";
import {useEffect,useRef,useState} from "react";
import {heightOf,type Doc,type Size} from "@/lib/studio/doc";
import {previewHyperframes} from "@/lib/studio/hyperframes-export";
type Player=HTMLElement & {seek:(time:number)=>void;pause:()=>void};
export function HyperframesPreview({doc,size,seek}:{doc:Doc;size:Size;seek:{time:number;nonce:number}|null}){
  const host=useRef<HTMLDivElement>(null);
  const player=useRef<Player|null>(null);
  const latestSeek=useRef(seek);
  latestSeek.current=seek;
  const [status,setStatus]=useState("Preparing source preview…");
  const [failed,error]=useState(false);
  useEffect(()=>{
    let active=true,cleanup:undefined|(()=>void),element:Player|undefined,timeout:ReturnType<typeof setTimeout>|undefined;
    setStatus("Preparing source preview…");error(false);
    const fail=()=>{clearTimeout(timeout);if(active){error(true);setStatus("Live preview unavailable on this device. Use the rendered preview instead.");}};
    (async()=>{
      await import("@hyperframes/player");
      if(!active)return;
      const data=await previewHyperframes(doc,size);
      cleanup=data.dispose;
      if(!active){cleanup();return;}
      element=document.createElement("hyperframes-player") as Player;
      element.setAttribute("controls","");
      element.setAttribute("width",String(data.width));
      element.setAttribute("height",String(data.height));
      element.style.width="100%";element.style.aspectRatio=data.width+"/"+data.height;
      element.addEventListener("ready",()=>{clearTimeout(timeout);if(active){setStatus("");if(latestSeek.current)element?.seek(latestSeek.current.time);}});
      element.addEventListener("error",fail);
      element.addEventListener("playbackerror",fail);
      // Trusted same-origin mode is required for private Blob URLs. Only our escaped
      // composition is accepted; arbitrary HTML and user-supplied URLs are never loaded.
      element.setAttribute("srcdoc",data.html);
      player.current=element;host.current?.replaceChildren(element);
      timeout=setTimeout(fail,20000);
    })().catch(fail);
    return()=>{active=false;clearTimeout(timeout);element?.pause?.();element?.remove();player.current=null;cleanup?.();};
  },[doc,size]);
  useEffect(()=>{if(seek)player.current?.seek(seek.time);},[seek]);
  return <div style={{width:"100%",maxWidth:"min(100%, "+(50*100/heightOf(size))+"vh)",minWidth:0,textAlign:"center"}}><div ref={host} hidden={failed}/>{status&&<p role={failed?"alert":"status"}>{status}</p>}<small>Source preview: check the rendered export for final framing, captions and audio.</small></div>;
}
