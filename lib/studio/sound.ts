// Reads sound on the server. Talking shots keep the voice filmed with them, so the lips always match.
import {
  ALL_FORMATS, BufferSource, BufferTarget, EncodedAudioPacketSource, EncodedPacketSink, Input, Mp4OutputFormat, Output,
} from "mediabunny";
import type { Word } from "./providers";

export type Sound = { bytes: Uint8Array; seconds: number };

export async function soundSeconds(bytes: Uint8Array): Promise<number> {
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    return track ? (await track.computeDuration()) - Math.max(0, await track.getFirstTimestamp()) : 0;
  } finally {
    input.dispose();
  }
}

// Check the actual track before accepting a provider clip. It may be longer
// than the edit slot because the provider renders whole seconds.
export async function clipVideoInfo(bytes:Uint8Array) {
  const input=new Input({source:new BufferSource(bytes),formats:ALL_FORMATS});
  try {
    const track=await input.getPrimaryVideoTrack();
    if(!track) return {seconds:0,decodable:false};
    const codec=await track.getCodec();
    const config=await track.getDecoderConfig();
    return {seconds:(await track.computeDuration())-Math.max(0,await track.getFirstTimestamp()),decodable:!!codec&&!!config};
  } finally {input.dispose();}
}

// Copies a clip's sound into its own small file, cut to the shot's length. Nothing is re-encoded.
export async function clipSound(clip: Uint8Array, most: number): Promise<Sound | null> {
  const input = new Input({ source: new BufferSource(clip), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    const codec = track && (await track.getCodec());
    const config = track && (await track.getDecoderConfig());
    if (!track || !codec || !config) return null;
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const source = new EncodedAudioPacketSource(codec);
    output.addAudioTrack(source);
    await output.start();
    let seconds = 0;
    for await (const packet of new EncodedPacketSink(track).packets()) {
      if (packet.timestamp < 0) continue;
      const end = packet.timestamp + packet.duration;
      if (end > most) break;
      await source.add(packet, seconds ? undefined : { decoderConfig: config });
      seconds = end;
    }
    if (!seconds) return null;
    await output.finalize();
    return { bytes: new Uint8Array(target.buffer!), seconds };
  } finally {
    input.dispose();
  }
}

// When to show each word of the script. The transcript gives the timing, never the wording: it may spell Hindi or a
// brand name differently. When the word counts differ, the script is spread over the time someone is speaking.
export function timed(line: string, heard: Word[], seconds: number): { text: string; start: number }[] {
  const words = line.split(/\s+/).filter(Boolean);
  if (heard.length === words.length) return words.map((text, i) => ({ text, start: heard[i].start }));
  const from = heard.length ? heard[0].start : 0;
  const to = heard.length ? heard[heard.length - 1].end : seconds;
  return words.map((text, i) => ({ text, start: from + ((to - from) * i) / words.length }));
}
