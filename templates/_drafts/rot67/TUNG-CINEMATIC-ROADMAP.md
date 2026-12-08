# D07.4 — NO WAY OUT
Status: new creative roadmap, approved for planning only; implementation and individual visual gates pending.
Baseline: main e78b2e9a3ae6d6d32a324329bddcf6c843ece86e restored the working D07.3f3 single-hit finale (finale.mjs blob 5170072563ad22a95eec6fb16ad485b5d03ac82b). The recovered audio2 controller and earlier scenes are frozen. The rejected G0–G4 experiment is retained on rot67-tung-breach at 92d3493f6ea125a17fa504e6ca271c95bc7e55af. This is a fresh branch, not a continuation of the rejected visual rig. No production code changed by this roadmap.

## Evidence and failure analysis
Owner's iPhone screen recording ScreenRecording_12-08-2026 09-45-34_1.mp4, reviewed as actual frames: at lab time ~0.98/1.34s the full-body figure is small, mostly static, with a mechanically moving bat; around 2.39/2.80s the crack network looks like thin straight diagram lines; at ~3.79/4.13s the screen shows regular polygon fragments and an almost circular polygon hole; at ~5.27/5.97s the reaching limb remains tiny and the screen's viewpoint barely interacts with it; at ~6.02–6.15s the camera zooms but the palm does not actually cover the lens, and dark fade follows. The small lab viewport further reduces immersion, though the limb and fracture design themselves are inadequate. These are visual observations, not audio or physical simulation validation. Owner rejected the result including the glass. Mathematical assertions are necessary supporting checks, never a substitute for visual review.

## Creative contract
Existing dark exit and Trespass again? trigger remain. No hint, no extra dialogue, no countdown. Passive scroll goes to normal footer. Tung approaches and strikes the SAME part of a fictional glass barrier three times; pauses and visible recoil separate the impacts. First hit chips and spiderwebs the surface, second visibly compromises it, third breaks a hand-sized opening. Tung lowers the bat, looks through the opening, reaches through with his free hand, fingers curl around the viewer's POV, then pulls the camera through the opening. Actual palm/finger occlusion motivates blackout, then return to the existing opening. Keep the character recognizable and the humour in the three TUNG knocks. No real device interaction, permission prompts, gore, physical damage claims, or navigation trap.

## Proposed shot list (timing is a starting point, not locked)
| Time | Beat | Visual intention |
|---|---|---|
| 0.00–0.55 | Entrance | Grounded step into medium close-up; gaze at lens; original face and bat readable. |
| 0.55–1.10 | Wind-up 1 | Shoulder, elbow, wrist, hips and weight shift; hold a brief anticipation. |
| 1.10 | Impact 1 | Visible contact, slight pane flex, dense local starburst, one heavy knock. |
| 1.10–2.05 | Recoil / pause 1 | Bat pulls off, glass damage stays fixed, Tung studies it. |
| 2.05–2.60 | Wind-up 2 | Different stronger body motion; no repeated loop. |
| 2.60 | Impact 2 | Original cracks lengthen and branch, tiny splinters; no passable opening. |
| 2.60–3.55 | Recoil / pause 2 | Short held stare, tension; glass stays compromised. |
| 3.55–4.10 | Wind-up 3 | Deliberate final commitment, stronger swing. |
| 4.10–4.80 | Impact 3 and shatter | Connected central fragments detach; visible sharp rim and thickness; debris falls and clears. |
| 4.80–5.30 | Inspection / lower bat | Tung peers into opening; his free hand lifts. |
| 5.30–5.85 | Cross the plane | Fingers enter first, then wrist; edge occludes rear portions. |
| 5.85–6.40 | Approach | Hand moves straight toward lens and becomes dominant in frame; palm detail and depth. |
| 6.40–6.80 | Grip | Thumb and fingers close around frame edges; contact creates jolt. |
| 6.80–7.15 | Pull | POV moves toward character and through hole with parallax; palm physically covers view. |
| 7.15–7.40 | Black / return | Only after occlusion and pull; one reset to existing home opening. |
Timing may extend or compress at individual visual gates. No automatic playback on passive scroll. Avoid strobe, excessive shake or long forced delay.

## Technical approach and decision gate
Build a scene with actual 3D coordinates, camera, character skeleton, surface normals and material, rather than reusing the flat image as a deformable character. Reference existing cutout for identity. Candidate A: a properly articulated textured 3D character and glass scene rendered in browser, with deterministic authored animation. Candidate B: a pre-rendered cinematic shot from the same 3D scene with matching portrait/landscape compositions, coupled to a deterministic site playback controller. Prefer the option whose approved render looks best and plays reliably on iPhone. A rendered clip is not a substitute for a rig if further edits cannot be reproduced; retain project/source and approved keyframes. No existing model assumed available, no invented provenance, no new generated or third-party assets until separately approved. A code-authored mesh is possible, but its likeness and topology must be validated before relying on it. Do not choose a rendering engine, add dependencies, buy assets, or commit to new character art before the first look/asset decision gate. If tooling cannot render the chosen scene or assets are unavailable, stop and disclose, not substitute a screenshot or wireframe as a finished effect.
- Perspective camera: mobile-first medium close-up from viewer position. Stable focal length through strikes; realistic parallax on approach and pull. Desktop framing must preserve contact and hand, not crop an arbitrary portrait.
- Material: wood grain, rounded forms, correct face, finger joints, contact shadows and matched warm lighting. Preserve coherent body and bat scale, use wrist/hand constraint to attach bat.
- Glass: virtual pane independent of body, with translucent material, edge thickness, highlight/refraction or carefully composited equivalent; anchored crack graph with multiscale branching and irregular geometry, not regular spokes or circles. All removed fragments derive from same pane mesh; hole shape follows actual fracture paths. Reflections should react to local lighting; avoid a uniformly bright white outline. Use small debris and larger fragments with rotational inertia and perspective; avoid flat polygons floating downward in a grid. Maintain visible intact glass around opening, no black disc, no cracks crossing missing region.
- Hand: fully modeled palm, thumb, finger segments, knuckles and wrist. Coherent skin/wood material with original character. Depth-tested geometry or true layered compositing with actual aperture; no teleport, no floating hand, no stretching a source cutout. Realistic grip must progress from open palm to curled fingers, with near-plane occlusion; no dark radial gradient used to hide a failed reach.
- Filmic effects: restrained motion blur only in fast movement; hold readable impact keyframe, localized pane vibration and camera response. Avoid repeated full-screen flashes. Sound on same clock as actual contact; no other scene audio changes.
- Development preview: full-screen phone-native preview (not tiny lab viewport); optional separate inspection panel with scrub/replay and frame stepping. Unlisted separate preview path with noindex, no navigation from visitor pages; on public repo "unlisted" is not private. Do not publish rejected experimental content to main. If a host cannot serve branch, deliver a tested offline clip or separate preview deployment, or request explicit approval for a narrowly scoped preview-only publication. Each gate requires an actual rendered output and playback confirmation before next.

## Sequential implementation roadmap: one visual gate per pass
### R00 — reference and visual look
A. Freeze baseline hashes (production finale, audio2, feed, HUSS, Pork, road, route HTML and existing assets). Make a reference sheet from original Tung and rejected recording. Define full-screen mobile composition, camera distance and lighting.
B. Present actual rendered still of close Tung facing viewer, with correct material and hand/bat proportions. Compare potential live 3D vs offline render workflows, asset provenance, editability, rendering capability and mobile cost.
Gate: owner approves look and asset/renderer route; no animation, fractures, or sound work yet.

### R01 — character asset / skeleton
A. Establish body, head, arms, elbows, wrists, fingers, thumb and legs; rig shoulder/hip and attach single bat to grasp. Test neutral, raised bat and open free hand stills; verify textured face remains familiar.
Gate: rendered close-ups and turn/pose checks; no floating limbs, incorrect silhouette or seams; owner approval.

### R02 — entrance only
A. Animate entry, actual foot/weight placement, torso/head alignment, stop at close-up. Hold eye contact. Keep intact glass invisible/subtle, no attacks.
Gate: 0.5–0.8s actual clip in mobile viewport; no whole-PNG slide, no distant figure; owner approval.

### R03a — first wind-up
A. Render anticipation only, shoulder/torso rotation and grip, set bat travel and timing. Hold raised pose briefly.
Gate: inspect actual playback and raised pose; owner approval before contact.
### R03b — first contact and recoil
A. Animate impact against an invisible plane, bat tip contact projected near centre; force transfers through shoulder and body. Bat rebounds, then body settles. No cracks yet.
Gate: actual contact frame, approach and recoil clip; no bat teleport or intersection through intact pane. Owner approval.
### R03c — first pause
A. Hold eye contact, subtle breathing and inspection; let bat settle. Do not overdo motion.
Gate: first swing/impact/pause feels weighted even without glass/audio.

### R04a — glass material and fracture look (still)
A. Produce separate rendered intact and damaged glass close-ups against recognizable Tung background. Design localized microcracks, thin irregular branches, thickness/specular highlights and slight refraction/contrast; dark background must still reveal edges. Compare crack appearance to reference, no regular web.
Gate: owner chooses the glass look before animating it.
### R04b — first impact fracture
A. Match approved contact frame; glass flexes subtly, central chip/starburst emerges outward quickly, settles; no hole. Keep crack network persistent and anchored.
Gate: one-hit clip, frame before/at/after impact and held glass still. It must read as glass, not a drawn SVG; owner approval.
### R05a — second wind-up, hit and pause
A. Add a different stronger swing while preserving the first hit exactly. Body anticipates, impacts same region, recoils and holds. Evaluate without new damage first.
Gate: first two swings have distinct motion and natural pauses.
### R05b — second fracture propagation
A. Grow approved existing branches unevenly into new radial and cross cracks, small splinters detach but pane remains structurally intact. Damage does not pop in as a whole overlay. Preserve first-hit pixels/geometry except appropriate lighting/physical changes.
Gate: actual before/after second-hit and pause clip; intact barrier still obvious.
### R06a — third swing
A. Add distinct final aggressive wind-up and strike; avoid repeating exact animation. Keep already approved first two swings and glass unchanged.
Gate: all three contacts feel distinct and escalate; actual rendered three-hit clip, owner approval.
### R06b — physical break / aperture
A. Remove an irregular connected cluster from the compromised pane on contact. Detached pieces inherit their actual fracture edges, size and orientation. Simulate or author credible impulse, angular motion, gravity and eventual clearing. Rim has material thickness and edge light; character/background clearly visible through hole. No passable opening until third impact.
Gate: separate slow-motion shatter clip, high-quality still immediately after breach, full-speed three-hit sequence. Owner approves shape, material, fragment motion and absence of floating line art.
### R06c — aftermath
A. Hold the broken rim in place; remaining fragments settle/fall out, bat withdraws, character peers through hole. Keep shot readable.
Gate: stable opening and coherent bat/eye pose before any hand work.

### R07a — open hand and raise
A. Show the real modeled hand at rest and open palm toward lens, fingers with individual joints. Lower and retain bat in other hand. Raise free arm from its shoulder; no duplicate limbs.
Gate: approved close-up hand and short raise clip; matched grain/shading and anatomy.
### R07b — crossing the hole
A. Animate fingertips first crossing pane, then palm and wrist. Aperture geometry is the collision/occlusion boundary. Keep rear arm visible behind glass where appropriate, front hand occludes rim only after crossing. Depth and fit checks for every keyframe and intermediate frame.
Gate: front/side diagnostic still and full-speed clip; clear behind-to-front crossing, no penetration through intact pane. Owner approval.
### R07c — reach toward viewer
A. Advance hand in camera-space; natural perspective, wrist connection and foreshortening. Palm should dominate frame by end without becoming a stretched flat image. Keep focus and appropriate motion blur.
Gate: actual mobile full-screen approach clip; near-hand silhouette must feel close, not tiny.
### R08a — grip only
A. Animate thumb and fingers wrapping around lens/viewpoint independently, with knuckle bending and real silhouette occlusion. Frame-edge fingers and palm approach; no camera pull yet.
Gate: grip close-up and clip; viewer feels grabbed, not punched or faded out.
### R08b — camera pull and blackout
A. Parent POV to virtual grip for a short move toward/through opening; separate foreground/background parallax and stable intact-glass geometry until crossing. Palm/fingers fill frame, then blackout motivated by physical occlusion. No premature dark gradient.
Gate: full-speed pull clip and frame-by-frame occlusion; owner approval. No home navigation yet.
### R09 — sound and complete animatic
A. Three distinctive TUNG impacts increasing in force, glass ticks on first two, burst on third, debris settling and grip/pull sound. Use approved local or procedural effects only; confirm with recorded audible playback. Align to frame contact IDs; no extra narration/music. Use lab-local audio only until integration; do not change audio2.
B. Full-screen continuous 7-ish second render on mobile and desktop. Owner approves rhythm, camera and audio; only then integrate.
### R10 — production integration and release
A. Separate finale-only module and styles, explicit button activation, existing home reset marker and focus behavior. Reuse shared audio2 context and existing sound preference without edits; local nodes and timers cancellable. Reduced-motion and low-performance alternatives (short static/sequential impact or direct accessible return), no screen shaking or flashing in reduced-motion mode. Escape/cancel and visibility changes, orientation/resize, double-tap, back/forward and pagehide cleanup; no pointer/scroll traps.
B. Regression: all three routes, passive footer, trigger and home reset once, HUSS original audio, Pork/ringtone, pond, confrontation, sign/road and previously approved assets; exact protected hashes. Device tests on iPhone Safari portrait/landscape and desktop. Confirm actual deployed URL and status separately. No main production merge until explicit owner approval; rollback to known working single-hit version.
Gate: actual site recording, audible cues, reduced-motion and navigation checks, owner release approval.

## Per-gate evidence / non-negotiable workflow
Every gate produces one actual playable/rendered deliverable, stills at start/contact/end when applicable, a brief changelog and comparison to last accepted checkpoint. No conceptual diagrams or numbers alone presented as proof. Record what was visually verified, device/browser and any blockers. Ask for explicit approval at the gate; a generic continuation applies only to the next checkpoint, not blanket sign-off. If a render cannot be made accessible for review, don't proceed to the next gate. Preserve each accepted version as a reversible commit. Main remains the single-hit ending until R10 approval. D08 remains deferred.


## R00 — first offline look-development test
See [R00-LOOKDEV.md](./R00-LOOKDEV.md). Actual 3D ray-traced portrait/landscape stills and reproducible C++ source supplied in the conversation. Close framing demonstrated, but character face remains too toy-like; no visual approval presumed. Recommend evaluating pre-rendered cinematic delivery, production engine and asset route not selected. No code or media changed on main, no new dependencies, R01 blocked pending approved likeness.


## Revised direction — existing hero identity locked (supersedes character reconstruction)
Owner rejected R00/R00.1A toy-like renders and confirmed the existing hero already has the right likeness. [R00-HERO-AUDIT.md](./R00-HERO-AUDIT.md) documents the exact canonical studio asset, actual Three.js image-plane architecture, limitations, and revised R01a–d gates. The old new-character/skeleton approach is superseded; preserve existing hero pixels and use source-derived local motion, with separate approved solutions for the missing hand views if needed. Existing glass, three-hit, reach and pull checkpoints remain, visual-first. Main and all production files untouched. Next R01a: actual full-screen still with exact hero artwork, no animation.


## R01a — canonical hero neutral composition
Standalone source-preserving preview and portrait/landscape SVG compositions under dev/tung-cinematic/. Exact approved hero asset retained; no face edits or animation. Seven framing checks passed. Browser/device visual review and deployment unverified; approval pending. No main changes. See preview README. R01b not started.


## R01b — source-coordinate joint and ownership study
Canonical hero art unchanged (1acc4cfbc66117814c391e9decb3247e6a82b9b9). Added rig-map.json (18 manually estimated landmarks, seven exclusive moving-region contours and residual body/face), joint-study.svg with embedded original art, joints.html and joints-portable.html. The preview compares original to neutral reconstructed decoded raster, isolates each plate and toggles joint guides. First-match ownership partitions 1,572,528 source-coordinate pixels. Protected face stays in body. 28 pure checks passed, including complete assignment, seven joint-region anchor checks, protected face and exact synthetic RGBA reconstruction. Actual decoded-image equality test runs inside preview; it has not been browser-verified here. Source coordinates and masks are provisional; the hidden shoulder and torso texture require clean-plate work at R01c. Hand wins ownership of the grasped handle, with exposed bat as separate plate. Neutral reconstruction is not proof of correct animated seams. No face edits, movement, glass, audio or production edits. Main unchanged; deployment and device review pending. R01c raised-bat pose only after review.


## R01c — first static raised-bat pose (visual gate pending)
Implemented source-texture pose of exact canonical hero, with bent elbow, preserved upper/lower arm lengths, and rigid original gripping hand plus bat rotated 150° together. Piecewise affine strip (14 shared-vertex triangles) deforms only bat-side arm; body, head, free arm and legs are unaltered apart from the local cut at the old arm/hand boundary. Original bat/hand removal and body mask use the same source contours; no second drawn bat. Slight overlapping triangle clips reduce raster seams. 61 geometric assertions passed for endpoint mapping, nonfolded triangles, limb/bat lengths and wrist/grip. Added raised-portrait.svg and raised-landscape.svg with embedded exact WebP source, raised-portable.html with neutral toggle, guides and fullscreen view, raised-pose.json with reproducible geometry. These are executable/static artwork compositions, not captured browser screenshots. Source asset bytes unchanged. Shoulder/torso seam and masked silhouette are approximate; hidden wood pixels not reconstructed and actual rendered appearance not verified. Raw GitHub fetch/local browser blocked; branch deployment not verified. No motion, glass, audio or production changes. R01d must wait for visual acceptance of the raised pose; correct masks/seams first if necessary.


## R01d — free-hand feasibility (prototype)
Using exact studio asset 1acc4cfbc66117814c391e9decb3247e6a82b9b9, preserve face, bat arm, bat and lower body. Pose free arm outward with a bent elbow and continuous shared-vertex source texture strip (10 triangles). Local torso repair samples nearby original wood; new open palm/five digits are authored curves with original wood texture and restrained shading, not an original source palm or photorealistic 3D hand. Finger landmarks provided for later articulation. Separate full figure, hand close-up and diagnostic compositions, standalone portable comparison with original. 42 geometric checks passed for triangle endpoints, orientation and arm lengths. Browser/actual render unverified; local network cannot resolve GitHub. This is a limited static feasibility test, not a convincing grab certification. Need visual review of palm material, joint seams and clean plate; if insufficient, obtain approval for a matched hand-only asset rather than redesigning Tung. No animation, glass, audio, integration or main changes. R02 not started.


## R02 — entrance and settled stare (isolated prototype)
Added entrance.html and self-contained entrance-portable.html, entrance-spec.json and entrance-engine.mjs. Exact canonical art 1acc4cfbc66117814c391e9decb3247e6a82b9b9 is retained. 1.02s authored timeline: first foot lifts/lands 0.05–0.36s, second 0.38–0.65s, subtle root lean and vertical weight shift, camera moves from wider frame to medium close-up, then holds from 0.78s. Individual leg source-texture triangle strips share hip/knee/ankle rows; support contact anchors fixed in scene space while the other foot moves, original torso/face/bat intact. At settle use original full source plate. Full-figure diagnostic mode, contact guides, pause/replay/scrub/frame step, speed and reduced-motion endpoint. 103 timeline samples and 11437 geometry/foot-anchor/camera checks passed; these do not certify gait or image seam realism. Manual masks may produce artifacts and source does not contain a side or rear view. Local GitHub raw fetch failed DNS; actual browser rendering and device/deployment remain unverified. No new artwork, swing, glass, grab, audio or live scene changes. Main remains previous single-hit ending. Next R03a only after actual visual review of entrance.


## R03a — first wind-up / raised hold (prototype)
New windup.html and windup-portable.html extend the original R02 timeline without changing its entrance engine or files. At 1.02s load the planted stance, then from 1.12–1.65s lift the original bat/hand through continuously rotated shoulder/elbow/wrist rows, ending at the R01c local pose; hold until 1.82s. Upper/lower arm lengths and rigid grip remain fixed; modest torso weight shift, planted feet, aspect-preserving crop adjustment as bat rises. 183 timeline samples and 12934 pure assertions passed (nonfolding arm triangles, exact joint/bat lengths, neutral and R01c endpoints, six viewport face/grip bounds). New standalone engine/spec and full timeline inspection controls. Original canonical art unchanged. Masks/torso seam and movement quality not visually certified, browser/device/deployment remain unverified. R02 entrance itself is still awaiting visual review; this combined preview is provisional, not approval. No strike/contact, glass, sound or production modifications. R03b next only after rendered review.


## R03b — first strike and recoil (isolated prototype)
Added first-strike.html, first-strike-portable.html, strike-engine.mjs and strike-spec.json. Earlier R02/R03a files remain byte-identical; combined playback extends to 2.52s. Start at the held R03a pose (1.82s); accelerate toward a projected tip contact at 2.03s, hold 40ms, spring back to a distinct recoil pose at 2.20s, then settle to a partially lowered stance at 2.52s. The local hand/bat plate foreshortens along its shaft axis as a planar perspective approximation; upper/lower arm lengths fixed and wrist/grip remain attached. Both feet retain planted anchors from the existing engine. Stable target at scene 599.013, 506.667; contact framing places it at 53%/52% of the viewport (normal view); optional guide and contact-frame jump. This is a projected contact marker, not a simulated 3D collision; no glass or sound. 141 sampled poses, 2420 pure checks passed, including nonfolded triangles, attachment and viewport contact; minimum triangle area ratio 0.0468 indicates considerable local compression, which may look unnatural. Visual seam quality, natural swing and actual browser playback not verified; earlier visual gates also pending. No production, shared audio or main modifications. R03c pause only after visual review.


## R03c — first pause and inspection (isolated prototype)
Added first-pause.html, first-pause-portable.html, inspection-engine.mjs and inspection-spec.json. R02/R03a/R03b files and strike contact at 2.03s remain unchanged. Extend 2.52s recoil endpoint to 3.38s: 2.52–2.72 slight whole-body lean in and modest bat settling, 2.72–2.92 inspection hold, 2.92–3.12 return to recoil stance, 3.12–3.38 deliberately motionless stare. Original face/eyes are not independently animated; the rigid original face texture only moves with torso. Camera stays on the established contact framing; fixed foot anchors from existing renderer. No second contact, no glass or sound. 173 new pose samples, 3121 numerical assertions passed, including unchanged endpoints, held pose, nonfolding arm triangles (minimum area ratio 0.7872), bone and grip attachment. Inspection-frame button, replay/scrub/speed preserved. Actual browser playback, mask seams, expressiveness and deployment remain unverified; previous visual gates remain provisional. Main and protected production files unchanged. R04a next: separate static glass material look study, not animated fractures.


## R04a — glass optical material study (static, separate)
Added glass-look.html, self-contained glass-look-portable.html, glass-look-engine.mjs and glass-look-spec.json. No changes to motion, contact timing, hero artwork, sound, main or previous files. Compare no glass / intact pane / first-hit fracture; adjustable reflection visibility and close-up mode. Canonical hero art behind independent glass. Deterministic irregular primary fissures, asymmetric branches, interrupted cross-cracks, microfractures, crushed central facets and sparse dust; no repeated concentric grid, no hole. Thin dark edges and directional highlights, scene-sampling refraction ribbons and subdued reflections are 2D optical approximations, not physical 3D glass simulation. 86 paths, 29 compression facets, 2288 pure assertions for geometry, unique IDs, deterministic generation and contact/bounds on seven viewports. Contact matches R03b normalized screen point (53%,52%); static test uses neutral framing, not the animated impact pose. No damage animation, fragments or shatter yet. Browser/device rendering unverified; direct raw GitHub network unavailable in local container. Visual approval pending; do not equate geometry tests with realism. R04b is first fracture growth after material review.


## R04b — first impact and progressive fracture (isolated prototype)
Added first-fracture.html, first-fracture-portable.html, first-fracture-engine.mjs and first-fracture-spec.json. R03c motion and exact first contact at 2.03s unchanged. Independent screen-space glass layer anchored to projected contact; intact prior to strike, then primary paths reveal by arc length, branches wait for parent junctions, cross-cracks wait for both ends, microfractures and facets grow locally. Complete at 2.227s and remains through inspection/end 3.38s. Final 86 fracture paths exactly match R04a coordinates; original artwork and prior material study untouched. SVG adaptation retains directional dark/bright edges, four grouped live scene-sampling refraction ribbons, central compression haze, subtle localized transient reflection and static fine facets; no black opening, detached debris, physical glass simulation, second hit or sound. Glass toggle, contact/settled/inspection jump buttons and existing replay/scrub controls. 20401 pure checks passed for no early damage, monotonic path length, exact final paths, persistence, seek and seven viewport contact calculations. Actual browser rendering, SVG compositing performance and visual realism remain unverified; earlier visual gates provisional. No main or production modifications. R05a next: second swing, contact and recoil before further damage.


## R05a — second wind-up, strike and pause (isolated prototype)
Added second-strike.html, second-strike-portable.html, second-strike-engine.mjs and second-strike-spec.json. First strike, first fracture, initial inspection, and all earlier preview files preserved. Extend 3.38s end pose through distinct deeper loaded stance at 3.86s, 100ms hold, faster 160ms attack to 4.12s, 40ms contact, rebound at 4.34s, settle at 4.68s and deliberate pause to 5.32s. Same projected target (599.013, 506.667) as first hit, contact lean 2.7° vs first 1.6°, using a different wrist/arm pose and calculated torso translation. Camera remains locked after first strike so damage stays fixed; first fracture renderer not changed and no further damage yet. Original artwork retained, planted foot anchors reused. 389 pose samples and 6238 numerical checks passed, including nonfolding arm triangles (min area ratio 0.0693), original bone lengths, grip, matching projected contact and exact transition endpoints. This is planar animation, not a measured impact force or physical collision. Actual rendering, optical appearance, leg/arm seams and mobile performance remain unverified; earlier visual gates still provisional. No audio or production modifications. R05b next: cumulative damage branching/extension from existing cracks with pane still intact.


## R05b — second fracture propagation (isolated prototype)
Added second-fracture.html, second-fracture-portable.html, second-fracture-engine.mjs and second-fracture-spec.json. R05a and preceding previews remain byte-identical. Same second contact at 4.12s, no change to motion or original 86 first-hit paths. 62 additional deterministic extensions, branches and microcracks grow by arc length from exact first-fracture tips/junctions or from newly reached parent junctions; 12 fine compression facets and 9 tiny transient rotating surface splinters appear locally. New growth complete 4.257s and persists through the 5.32s pause; splinters clear, no aperture or removed pane geometry. Independent secondary optical layer preserves original glass and refraction; new edge highlights and localized pulse are SVG approximations, not physical glass simulation. First/second damage seek buttons, existing replay/scrub/speed. 36383 pure checks passed for deterministic topology, parent timing, zero early damage, monotonic growth, final geometry, splinter cleanup and portable equivalence. Actual browser rendering, visual realism, mobile performance and deployment unverified; earlier gates provisional. No main, production or audio changes. R06a next: distinct third swing, only after visual review.


## R06a — third swing and projected contact (isolated prototype)
Added third-strike.html, third-strike-portable.html, third-strike-engine.mjs and third-strike-spec.json. R05b and earlier files remain unchanged. Extend exact 5.32s endpoint: final draw-back to 5.52s, deeper wind-up to 5.91s, held anticipation to 6.04s, 140ms drive to third contact at 6.18s, 40ms hold, recoil to 6.41s, bat lowers to 6.76s and held aftermath through 7.02s. Loaded torso offset -48 and lean -4.6° versus second -34/-3.1°; impact lean 4.2° versus second 2.7°. Shorter planar bat projection at impact, same source grip and projected contact target. Camera locked and both prior fracture layers unchanged; no third damage, aperture or new fragments. Third-contact seek and existing replay/slow-motion/scrub controls. 859 sampled states and 46,471 numerical checks passed for transition, arm/leg mesh orientation (min signed ratios .069329/.920090), limb lengths, wrist/grip attachment, planted feet, shared impact point and seven viewport camera checks. Both HTML scripts compile and portable/relative variants match after artwork URL normalization. Motion is planar and contact projected, not physical force or verified 3D collision. Browser/device rendering, appearance, seams, performance and deployment unverified; prior visual gates provisional. No audio, production or main changes. R06b next: irregular physical breach and fragment separation, after visual review.


## R06b — irregular pane breach and falling fragments (isolated prototype)
Added breach.html, breach-portable.html, breach-engine.mjs and breach-spec.json. Preserve all three strikes, previous fractures and third contact at 6.18s; extend held final pose only from 7.02 to 7.24s for debris clearance. Ten existing primary/extended radial paths and seven first-hit cross-cracks partition the selected central pane region into 17 non-overlapping pieces by shared edges; ten newly authored irregular connecting fracture paths form its perimeter. No regular polygon or black disc: a shared SVG luminance mask removes exactly the detached regions from both prior glass layers and reveals the existing live artwork behind them. Exposed edges computed from fragment adjacency, with directional edge thickness/glints and no interior cracks after complete detachment. Pieces inherit actual pane boundaries and clipped pre-existing fracture traces; staggered separation from 6.206s to 6.322s, independent outward impulse, gravity, rotation, tilt, perspective scale and translucent scene-sampled facets. Debris clears eight tested viewport geometries by 7.24s. 71,747 pure checks passed for polygon simplicity, edge intersections, conserved area, deterministic geometry, causal detachment, persistent opening, exposed boundary, finite motion and viewport clearance; both scripts compile and portable equivalence passes. This is an authored planar optical approximation, not a physical 3D shatter or validated material simulation. Actual browser rendering, clip/mask behavior, realism, performance and deployment remain unverified; earlier visual gates provisional. No hand, audio, production or main changes. R06c next: inspect the opening and settle the aftermath after visual review.
