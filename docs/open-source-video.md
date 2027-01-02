# Open-source video tools

## HyperFrames
[HyperFrames](https://github.com/heygen-com/hyperframes) is Apache-2.0. Credstacks pins the browser player to 0.10.87 and serves the matching runtime and license locally. The embedded preview loads only application-authored HTML and private, revocable Blob URLs. The preview document also has a restrictive content security policy limiting scripts and connections to the local origin and local media URLs; the fixture passed with that policy. The export ZIP includes source media, captions, audio and an end card. Rendered Studio MP4 remains the authoritative export. The live timeline is a source preview, not a claim of identical output or AI reframing. No new provider requests are made.

Local test: the pinned player became ready for a generated 360 × 640, 3-second fixture and sought to 1.5 seconds; screenshot confirmed the expected second scene and caption. The pinned CLI also rendered the same fixture with strict checks (90 frames at 30 fps, H.264, AAC), FFmpeg decoded the full file, detected cuts at 1s and 2s and confirmed non-silent audio. No customer media or paid AI was used.

## Bloodshot
[Bloodshot v0.1.2](https://github.com/anomalyco/bloodshot/tree/v0.1.2) source is MIT licensed. Its native release also bundles FFmpeg libraries with their own license obligations; do not distribute binary packages in the web app. This is a local development/QA integration, **not** a deployed runtime dependency or generative model. Obtain an appropriate signed binary through the upstream release service and verify its signature using the upstream instructions before execution. Keep the upstream notices.

Run `node scripts/video-quality.mjs /path/to/export.mp4` for metadata, full decode and scene landmarks; add `--expected=1,2` to compare known hard cuts within one frame. To compare Bloodshot picture landmarks, set `BLOODSHOT_BIN` to a verified local binary and add `--bloodshot`. Do not pass untrusted binaries or remote media. The script reports diagnostic observations, not artistic approval or product fidelity. The FFmpeg fixture passed. Native Bloodshot execution is pending because the release download was unavailable in the development environment, so the comparison must be verified before considering deployment.

## Other evaluated code
Diko AI Film Director is publicly visible, but the earlier license review found no root LICENSE or confirmed commercial-use grant. Do not incorporate its code without an explicit compatible license. General production ideas can be implemented independently. HyperFrames Apache-2.0 requires preserving applicable license and notices; review vendored assets and transitive dependencies before redistribution. Existing Mediabunny export remains unchanged.

## Remaining foundation validation
Test full-length mobile preview/export, provider-backed product handling and lip sync, verify actual generation cost, and benchmark native Bloodshot against FFmpeg. Consider a render worker only after checking cost, concurrency and licensing. Do not spend AI credits for tooling-only tests.
