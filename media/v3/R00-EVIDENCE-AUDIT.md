# R00 — Evidence audit
Status: source and baseline review complete; awaiting checkpoint approval. No new footage claimed.

## Baseline
- V2 script and capture workflow remain at commit 92580749f7d2ef16bb5cb6349d0718e49aa10987.
- Actions run 49048265820; archive artifact 16647828025; archive SHA-256 a7b1db166113bf58bfde7f0495843cd3bf8d298b438746f99e95a9fec8336d7a, verified against downloaded archive. Artifact expiration March 13 2027; local downloaded baseline retained for current production review, not permanent remote archival.
- V2 MP4 SHA-256 1db5ae59c426ca60fe03cd8d9802bff042c41037c3213e1ad094960f6b663d67; ffprobe: 191.75 s, 1280x720, 24 fps H.264 plus AAC. Audio is silent by V2 export design.
- Visually sampled the uploaded 193.13s phone review and inspected first annotation still for all 11 V2 sections. This was a targeted visual audit, not frame-by-frame motion verification.
- Repeated stills and large boxes dominate V2; coastal cards show settled actors rather than arrival, Huss freezes on one pose, call notes reuse incoming screen, pond notes lack demonstrable vehicle approach, expulsion shows sign, finale shows pre-impact character rather than complete breach. Some scene order/pacing issues require fresh clean captures.
- V2 source script intentionally reused one screenshot for every note within a scene; real-time clips were truncated to the last few seconds. These are confirmed structural causes, not simply compression problems.

## Source provenance
Pin website revision bbac73e7e10850a218949c2a151d26be4ae7ee14 (approved three-strike finale integration). V2 deployment revision was not logged; do not retroactively claim it matched this hash. V3 should use the pinned checkout unless deployment identity is independently confirmed.

| Claim family | Source evidence | Required visible proof |
| --- | --- | --- |
| Studio | awakening.mjs:24–28,49–54,79–89; exhibition.mjs:102 | Distinct camera/lighting frames, eye transition, opposite lift phases |
| Coast | encounter.mjs:6,14–26 and enter/finish/lock; coast-life.mjs:80–97 | Full wall-clock entrances, ordered settled states and actor interaction |
| Huss | feed.mjs:17–35; huss-rig.mjs:20–27; huss-bridge.mjs:23–40; huss-sound.mjs:81–103 | Takeover, full reps, rig anchors and cues. Actual rig is a 2D clipped-image/canvas articulation, not 3D skeleton |
| Pork | pork.mjs:15–23,59–69 and answer/begin | Incoming, missed, second attempt, connected and ended; ring buffer/callback |
| Road | road.mjs:14–48,56–78,82–149,190–241 | Pond, advancing vehicle, dialogue/caption, exit in order |
| Finale | finale.mjs:13–31; finale/rig/renderer.mjs:329,416,441–462; three-strike-mechanics.mjs:2–3; shatter-final-model.mjs:3,56–57; grab-refinement-motion.mjs:5; stance-pacing-motion.mjs:3–13; audio-score.mjs:7–36 | Full three-hit run with persistent damage, aperture, approach, grab and reset |

## Capture-specific corrections
- Exact source impact anchors: 1.2, 3.59, 5.985 s; all precede the retime interval. Source grab 12.94 s; source blackout 13.86 s. Renderer playback is 13.78 s, source duration 14.28 s. Use source module playbackAt() for all marker mapping. Dedicated renderer API readiness and actual reference recording are mandatory; no guessed timing.
- Focus boxes remain unresolved (null) until actual capture/projection. This is deliberate, since precise coordinates cannot be verified on unseen V3 frames. Annotation rendering must fail if focus not resolved. All 11 sequences and 29 candidate notes have anchor definitions in shot-manifest.json; 29 is a working inventory, not a commitment to include every note.
- Runtime values must be sampled from actual scene datasets or renderer output. Diagrams of camera, layers and state flows are labeled explanatory. Do not manufacture telemetry.
- ASSET-PROVENANCE.json includes third-party material with noncommercial or unverified underlying rights. Public promotional release audio/visual rights require review; internal preview can proceed. No clearance implied.
- R01 gate: short preview of opening/scroll/real-time entrance, verified source revision, logged state and actual cadence, compatible MP4. R00 introduces no capture engine or new video.
