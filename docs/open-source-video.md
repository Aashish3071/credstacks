# Open-source video foundation (2 January 2027)

## License review

- HyperFrames (https://github.com/heygen-com/hyperframes/blob/main/LICENSE): Apache-2.0. Commercial use, modification and distribution are permitted subject to its conditions (license, applicable notices, changes notices and patent terms). This PR implements the publicly documented composition format, not a vendored distribution. Before bundling the CLI/player, pin the exact release; record dependency licenses, include upstream LICENSE/NOTICE as applicable and review runtime binaries/assets separately. Hosted HeyGen services are not included.
- Bloodshot (https://github.com/anomalyco/bloodshot/blob/dev/LICENSE): MIT. Commercial use permitted with copyright/license notice for copies or substantial portions. Its code-first native/Blood stack is not a drop-in Next.js browser editor; no code or dependency has been copied in this PR. Evaluate a narrow integration only if it fills an identified gap. Do not ship its bundled media or third-party dependencies until reviewed.
- Diko AI Film Director (https://github.com/zhaidike123456ai-ux/diko-ai-film-director): publicly visible six-skill agent pack for scripts, shot planning, art assets and provider prompts. The root has no LICENSE file or confirmed commercial grant. Not installed or copied; commercial integration requires explicit permission or a suitable license. General production concepts can be implemented independently for advertising workflows.
- Existing Mediabunny browser export stays unchanged. No extra direct AI provider or licensing dependency introduced.

## Integration

Finished product video/UGC projects can download an offline HyperFrames-compatible ZIP with index.html, source shots, timed captions, original-product end card, mixed PCM audio (when present) and README. Unzip then use the official CLI: `npx hyperframes doctor`, `npx hyperframes lint`, `npx hyperframes preview`, `npx hyperframes render`. See https://hyperframes.heygen.com/concepts/compositions and https://hyperframes.heygen.com/developers/overview. The external editor can change timing and composition; this first adapter does not include a browser-embedded timeline, independently editable audio stems, editable end-card layers or guaranteed identical crop/caption styling to Studio. No automatic upload or external access to private assets.

Next: pin and run the real CLI on a non-AI fixture, confirm playback and audio/frame sync; then evaluate an embedded Player and timeline editor with save/undo/trim/reorder and an isolated render worker (Chromium/FFmpeg), rather than running a native render inside the Vercel request. Assess browser memory for large archives and mobile usability.
