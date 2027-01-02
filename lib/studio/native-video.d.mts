export type NativeReport={duration:number;decoded:boolean;blackStarts:number[];silenceStarts:number[];audio:boolean;bloodshot:null|{cuts:number[];silences:{start:number;end:number}[]}};
export function nativeVideo(bytes:Uint8Array,options?:{ffmpeg?:string;bloodshot?:string;convert?:boolean}):Promise<{file:Buffer|null;report:NativeReport}>;
export function nativeAudio(bytes:Uint8Array,start:number,seconds:number,ffmpeg?:string):Promise<Buffer>;
