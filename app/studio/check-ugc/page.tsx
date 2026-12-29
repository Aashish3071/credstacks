"use client";
import { UgcDirector } from "@/components/studio/UgcDirector";
import type { Project } from "@/lib/studio/project";
import "../studio.css";
import "../composer.css";
import "../ugc.css";

const initial:Project={id:"qa",updated:0,selected:0,mode:"custom",pack:{photo:"qa",subject:"ATTITUDE Body Cream",adType:"ugc",detail:"Pear & Amber",lang:"en",goal:"intro",clip:false},messages:["Test"],
concepts:["Texture test","Morning routine","Scent spotlight"].map(title=>({title,hook:"Watch how it spreads",voice:"female",creator:"Maya",presenter:"An adult brunette in a white tee",music:"Soft acoustic",plot:"Show the cream in use.",shots:[7,7,7,6].map((seconds,i)=>({seconds,words:"See it in use",line:"Watch how it spreads.",action:"Set down the tube and spread the cream.",setting:"A bathroom with a window",camera:"Overhead · Close-up · Steady",view:i===2?"application":"speaker",talk:i!==2}))}))};
export default function Check(){
 return <div className="studio unified" data-page="studio"><main><UgcDirector initial={initial} enabled={false} saved={[]} balance={24} persist={async()=>{}} generate={async()=>{}} editBrief={()=>{}}/></main></div>;
}
