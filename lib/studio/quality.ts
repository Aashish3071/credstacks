// Compare the audio that will actually be mixed, after any clip trimming.
type Word = {text:string;start:number;end:number};
const words = (value:string) => value.normalize("NFKC").toLowerCase()
  .replace(/['’]/gu,"").match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];

export function speechIssue(line:string, heard:Word[], length:number) {
  if (!heard.length || !Number.isFinite(length) || length<=0) return "Speech could not be verified";
  const expected=words(line);
  const actual=heard.flatMap(w=>words(w.text));
  if (!expected.length || expected.join("")!==actual.join("")) return "The recording differs from the approved script";
  let end=0;
  for(const word of heard) {
    if(!Number.isFinite(word.start)||!Number.isFinite(word.end)||word.start<0||word.start>end+1.5||
      word.end<word.start||word.end<end||word.end>length+0.15) return "Speech timing is interrupted or clipped";
    end=word.end;
  }
  if(end<0.35 || end<expected.length/6) return "Speech ends too early";
  return null;
}

export function exportIssue(expected:number, seconds:number, needsAudio:boolean, audio:boolean) {
  if (!Number.isFinite(seconds)||seconds<=0||Math.abs(seconds-expected)>0.15)
    return "The exported video duration differs from the storyboard. Retry assembly.";
  if(needsAudio&&!audio) return "The exported audio track is missing or cannot play. Retry assembly.";
  return null;
}

// Only use for existing media. A read failure must never resubmit generation.
export async function loadMedia<T>(read:()=>Promise<T>):Promise<T> {
  try {
    const result=await read();
    if(result!=null) return result;
  } catch { /* transient file read */ }
  await new Promise(resolve=>setTimeout(resolve,350));
  return read();
}
