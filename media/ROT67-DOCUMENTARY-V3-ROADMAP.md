# ROT67 — Engineering Documentary V3
Status: R00–R07 passed for progression. R08 standalone annotated proof passed run 49165024487, artifact 16697775830; explicit approval of annotated proof still pending. R09 independent source-score and brand preparation initiated; no cumulative assembly. R10 planned.

## Creative brief
A completely straight-faced, high-production engineering documentary about an absurd website. The engineering must be real; the absurdity should emerge naturally from the subject. V2 proved the concept, but reused identical frames for successive notes, highlighted whole scenes rather than components, sometimes recorded the wrong state, omitted crucial motion (especially the final breach), and used silent audio. V3 must demonstrate each claim in actual desktop footage before explaining it. Do not simply add more text.

## Non-negotiable production rules
- Actual desktop website footage only; no generated replacements, mobile screen recordings or fabricated engineering telemetry. Keep main and the draft website unchanged. Any capture-only instrumentation must be isolated to the browser session or local production files and must not change the website's visible behavior.
- Preserve 16:9 desktop framing, minimum 1280×720; target 1920×1080 if capture performance supports it. Prefer 30 fps with deterministic sampling for scroll scenes and measured real-time capture for wall-clock scenes. Do not label duplicated or interpolated frames as native 60 fps.
- One claim, one visibly relevant moment, one precise callout. Play → freeze → draw annotation → explain → retract → resume from the same moment. Never use the same static shot for three unrelated notes.
- Use restrained gold lines, thin brackets, neutral typography and legible off-subject text. No giant generic rectangles, arrows for decoration, repetitive lower thirds that obscure the subject, or fictitious numbers. Diagram arrows are allowed when they convey real technical relationships.
- Retain actual site audio when available and legally appropriate. Use original or properly licensed instrumental score only. Do not clone voices or assume existing meme audio is cleared for public promotion. No music with unverified rights baked into the public export.
- Target editorial duration about 2:45–4:00; prioritize clarity and the complete finale over an arbitrary length. Each text hold is calculated from reading length and tested on phone playback. Silent review export acceptable during intermediate passes, not the final intended cut.

## R00 — Baseline, inventory and evidence manifest
- [x] Preserve V2 video, script and run as immutable comparison references.
- [x] Audit the V2 review recording and existing source modules: awakening, encounter, coast-life, feed, huss rig/sound, pork, road, finale and finale/rig.
- [x] Record the exact source revision used by each capture. Establish a shot manifest with scene ID, trigger, source file/function, expected DOM/renderer state, capture interval, annotation IDs, focal box normalized coordinates, audio cue and failure behavior.
- [x] Create a source-backed evidence sheet. Distinguish real runtime values from explanatory schematic diagrams. Avoid claiming a real skeleton, camera path, or exact geometry where the underlying implementation uses composited art instead.
- Gate: static review completed, eleven sequences mapped, original site unchanged; user approval pending. Focus coordinates and deployment identity remain explicitly unresolved until R01 capture. No footage render required.

## R01 — Capture engine and repeatable timing
- [ ] Split V2 monolithic script into capture, evidence/manifest, overlay, assembly and validation stages; retain a single reproducible entry point.
- [ ] Capture fresh desktop runs from verified deployment or a pinned local checkout. Record URL, revision, viewport, renderer and browser version. Local fallback must be explicitly logged.
- [ ] For scroll-driven motion: sample eased positions at fixed output-frame intervals, wait for render completion, save frames and assemble constant-frame-rate clips. Select duration from scroll distance and visual complexity; avoid abrupt acceleration and arbitrary last-N-second clips.
- [ ] For real-time entrances/video/calls: record continuously at a measured cadence; wait on actual states, not fixed sleeps. Preserve real wall-clock animation and audio. Do not slow browser time unless the scene has a verified deterministic capture clock. If cadence is inadequate, recapture rather than relying on cosmetic interpolation.
- [ ] Preload/decode assets; verify fonts, WebGL first-frame readiness and no missing media. Log scene state, timestamps and frame IDs. Detect stuck scroll, skipped entrance, unexpected reload, black frames and wrong-state captures. Fail closed, rather than captioning the wrong scene.
- [ ] Preserve clean source clips and stills independently, with audio stems where available. Repeated edits must not require recapturing everything.
- Gate: short desktop test showing opening, a scroll transition and a timed entrance; inspect actual frame cadence and correct target states. Output playable H.264/AAC preview.

## R02 — Editorial annotation system
- [ ] Design a restrained technical overlay: evidence region remains visible; darken only outside the relevant component where useful. Place captions outside focal region with safe margins and two/three-line wrapping.
- [ ] Implement an edit-decision list (EDL) with source frame, in/out, hold duration, focus rectangle/path, text, diagram, entrance/retract animation and exact resume point. Separate source time from output time.
- [ ] Animate bracket/line introduction, text reveal and dismissal in a short, consistent sequence. Use a brief clean beat between notes. No perpetual overlay.
- [ ] Support source-backed diagrams: component outlines, camera path schematics, actual cosine curve and repetition markers, state machine, timed event rail and audio-clock illustration. Label schematics as explanatory, runtime data only when captured.
- [ ] Add safe-area, collision, overflow and contrast checks; render contact sheets. At 720p, target 26–30 px body text and 34–40 px title, scale with resolution; test real readability.
- Gate: 15–25 second proof with three distinct Tung moments and precise visual focus, not three captions on one still. Approve visual language before full production.

## R03 — Tung opening and optical crossing / 6–7
- [ ] Capture the full studio camera movement, lighting changes, layered subject and text staging. Use three distinct frames for depth/compositing, camera choreography and render scheduling. Where appropriate, show a source-backed schematic alongside the visible evidence, not fake GPU counters.
- [ ] Freeze on the eyes when explaining projected eye coordinates; show eye projection, blackout and arrival as separate visual beats.
- [ ] Capture 6 and 7 at opposite phases, then let the alternating motion play. Highlight each numeral/hand separately; annotate independent lift values and alternating channels.
- [ ] Use the V2 line “a two-channel system for a two-number problem” only once, after the audience sees both channels.
- Gate: opening through 6/7 is visually complete; no generic full-scene boxes, no mislabeled freeze, visible alternation.

## R04 — Coast and the three character entrances
- [ ] Capture the coastal reveal, Tralalero 3.2 s, Patapim 3.6 s, Bombardiro 4.2 s as separate real-time entrance clips. Validate against encounter.mjs config and waiting/loading/entering/settled state transitions; verify the actor and its actual animation.
- [ ] Tralalero: freeze during water/land arrival and at settled card; demonstrate the entrance trigger and interaction enablement.
- [ ] Patapim: freeze on arrival and completion; explain sequential dependency (25% runway threshold) and animationend/watchdog recovery with a small lifecycle diagram.
- [ ] Bombardiro: freeze on aircraft entrance and settled interaction; explain 50% runway threshold and its dedicated animation.
- [ ] Resume every entrance after interruption. Include enough actual footage to establish distinct movement; no three identical coastal images.
- Gate: all three arrivals visible and in order, no wrong actor/state; each scene preview approved.

## R05 — Huss Huss Huss biomechanics
- [ ] Capture the real private-site/feed takeover and narration before exercise. Preserve the entry and then sample the full exercise interval in both normal and reverse scroll test (reverse for QA, not necessarily final cut).
- [ ] Show at least one complete visible repetition and ideally all three in an uninterrupted demonstration. Freeze at top and bottom of a rep; highlight actual articulated parts or image rig anchors. Any skeletal overlay must match the rig and be labeled schematic if illustrative.
- [ ] Plot actual function P(phi) = ((1-cos(2*pi*phi))/2)^0.8 and three cycles across normalized exercise progress; mark the current sample from captured state. Explain integer rep count and fractional phase, not an invented biomechanics model.
- [ ] Demonstrate shared push value driving rig, camera, room motion and rep indicators; highlight each component at its relevant moment. Retain original voice/cues if cleared.
- Gate: curve matches code and observed motion, all rep states correspond to footage. No annotation while the scene is still showing the coast or unrelated takeover.

## R06 — John Pork telecommunications
- [ ] Capture incoming call, ringing, first decline, 2.2 s callback, answer, connected portrait/dialogue and ended state. Use an independent replay/run where necessary so the main narrative remains coherent. Confirm actual state before capture.
- [ ] Show finite-state diagram with highlighted active node and real branch transitions. Demonstrate ringtone buffer and callback on the relevant visual/audio event; distinguish recorded state from schematic.
- [ ] Keep the phone readable and highlight actual controls/status, not the whole viewport. Use “No actual pig is contacted” after the call behavior has been shown.
- Gate: incoming, missed, callback, connected and ended states are genuinely visible; ringtone if available; no repeated incoming still used to claim all states.

## R07 — Pond, vehicle, confrontation and expulsion
- [ ] Capture cut → blackout → reveal → calm, then actual pond and truck approach before confrontation. Wait on road phase, truck progress/parked state and playback state; do not scroll through the trigger without verifying arrival.
- [ ] Show water ripples/ambient simulation in one moment, truck position/scale and synthesized engine in another. Annotate real scroll progress, not invented distance or speed.
- [ ] Play enough of confrontation to establish the joke; show media format arbitration and currentTime-based caption lookup using a timeline graphic. Avoid replaying the same confrontation before the pond.
- [ ] Capture the final sign, turn/departure and fade in order. Explain timed handoff and native scrolling with visible evidence. End at the actual trespass-again prompt.
- Gate: correct chronological order, truck visible before dialogue, expulsion demonstrated; no jump across the scene.

## R08 — Final breach (climax; separate mandatory approval)
- [ ] Inspect finale renderer and audio score, obtain exact event markers from source. Do not use guessed time offsets. Capture whole run from clicking Trespass again through reset.
- [ ] Prefer a verified deterministic render-time capture method for the dedicated renderer, provided its output matches the live site; otherwise record continuous real-time footage and extract exact event frames. Preserve the final site behavior.
- [ ] First hit: freeze at visible initial fracture, highlight crack region; explain impact event.
- [ ] Second hit: freeze at cumulative fracture state; distinguish persistent damage from new impact.
- [ ] Third hit: freeze at actual opening; explain aperture/breach composition using the real implementation.
- [ ] Approach: show Tung closing distance; explain depth/perspective using actual scene geometry.
- [ ] Reach: freeze at arm crossing foreground; explain occlusion and layer ordering. Then remove annotations and let the final grab play uninterrupted.
- [ ] Keep reset evidence in production logs; use a cinematic cut to black after the grab rather than spoiling the ending with excess technical slides. Original impact audio where cleared; align to source event markers.
- Gate: all three impacts, accumulating cracks, opening, approach and reach visibly demonstrated; final grab uninterrupted. Compare against actual reference footage, not a static end prompt. Do not assemble final documentary until this passes.

## R09 — Audio, editorial assembly and brand ending
- [ ] Capture or export authorized site audio separately (browser audio capture or source-linked reconstruction where exact and appropriate); align with original source event clocks. No silent placeholder advertised as original sound.
- [ ] Add restrained original/licensed documentary instrumental and subtle annotation stings. Duck music under narration, ringtone, confrontation and impacts. Freeze source audio cleanly, avoid looping speech, resume at exact cut points; apply short fades.
- [ ] Assemble approved sequences in narrative order, interleave playback and annotations, use editorial compression on redundant details. Aim for 2:45–4:00, adjust if reading or climax demands.
- [ ] Use actual approved Boomer logo outro from Essence reel if recoverable; preserve its visual identity, strip any unlicensed accompanying music. Cut to black with “While they were out partying btw.” then brand reveal. If logo asset cannot be recovered, flag it instead of inventing replacement.
- Gate: complete rough cut, compare with V2; check pace, audio rights/provenance and synchronization.

## R10 — Final audit and export
- [ ] Review entire video, not merely contact sheets. Confirm visual claim/state correspondence for every note and inspect transition cadence, duplicate frames, compression artifacts, clipping, typography, safe margins, synchronization and ending.
- [ ] Automated QA: ffprobe stream/duration/dimensions/CFR checks; decode full output with ffmpeg; detect blank/frozen stretches outside intended holds; assert expected scene IDs, evidence frames, unique notes and final event coverage. Store QA report and contact sheets.
- [ ] Export desktop master and iPhone-friendly MP4: H.264 yuv420p, appropriate profile/level for resolution, AAC-LC 48 kHz, faststart, constant frame rate; 720p fallback if 1080p playback is problematic. Verify actual files play; no unsupported claims about iPhone testing unless performed on device.
- [ ] Publish video artifacts on isolated media branch workflow, with direct MP4 retrieval and preview for each checkpoint. User approves before advancing; main remains unchanged.
- Gate: final sign-off on complete footage, all audio rights confirmed for intended use, no unaddressed blockers, playable MP4 and QA report.

## Implementation sequence and checkpoint policy
R00 → R01 → R02 → R03 → R04 → R05 → R06 → R07 → R08 → R09 → R10. Implement one checkpoint at a time. Keep reusable approved captures and annotations; do not regress approved scenes. Every checkpoint records commit, workflow run, source revision, preview artifact, evidence/QA and unresolved issues. A successful CI run is not visual approval. Do not advance past a failed capture or silently substitute a frame. Record explicit approval in this file, then proceed.

## Progress register
| Checkpoint | Status | Preview / evidence | Approval |
| --- | --- | --- | --- |
| R00 baseline/manifest | Approved | [Evidence audit](v3/R00-EVIDENCE-AUDIT.md), [shot manifest](v3/shot-manifest.json) | User advanced to R01 |
| R01 capture engine | Automated QA passed | [Run 49053746853](https://github.com/StefanSaladino/website-templates/actions/runs/49053746853); approved-source artifacts 16650902402 / 16650897454 | User authorized continuation; full-motion visual review still recommended |
| R02 annotation engine | Automated tests and proof passed | [Run 49060447230](https://github.com/StefanSaladino/website-templates/actions/runs/49060447230), artifact 16653159832 | Sampled visual review passed; user authorized continuation |
| R03 Tung / 6–7 | Render and automated QA passed | [Run 49062086017](https://github.com/StefanSaladino/website-templates/actions/runs/49062086017), artifact 16654441106 | User liked preview and authorized R04 |
| R04 coast | Capture and annotated export passed | [Run 49120262902](https://github.com/StefanSaladino/website-templates/actions/runs/49120262902), artifact 16678891997 | Contact sheet reviewed; progression authorized |
| R05 Huss | Capture and annotated proof passed | [Run 49127363373](https://github.com/StefanSaladino/website-templates/actions/runs/49127363373), artifact 16681876067 | Sampled visual review passed; user authorized progression |
| R06 John Pork | Capture and annotated export passed | [Run 49140603648](https://github.com/StefanSaladino/website-templates/actions/runs/49140603648), artifact 16687183757 | Sampled visual review; ringtone pending R09 |
| R07 road and expulsion | Capture and annotated export passed | [Run 49141854048](https://github.com/StefanSaladino/website-templates/actions/runs/49141854048), artifact 16688300421 | Sampled visual review passed; source-media rights pending |
| R08 final breach | Model, live equivalence, standalone annotated render passed | [Run 49165024487](https://github.com/StefanSaladino/website-templates/actions/runs/49165024487), artifact 16697775830 | Await explicit approval of annotated climax |
| R09 sound/assembly/brand | Independent source-score proof initiated; original Essence brand frame recovered locally | [Score export](v3/export_r09_finale_audio.mjs) | No assembly until R08 approved; third-party media rights unresolved |
| R10 final QA | Planned | — | — |
