# D07.3g — BREAKING THE FOURTH WALL
Status: proposed implementation roadmap for owner-requested three-hit, breach and grab finale; no runtime changes yet.
Baseline: main 35d2596e8d6e4808840350dc61527c85dd618074 (D07.3f3). Owner confirmed sound restored before this request. Preserve the working audio2 shared context, all approved earlier chapters, media bytes, route navigation and existing first-play confrontation rule. This supersedes the single-hit ending choreography only. Do not begin D08 until the new finale is accepted.

## Creative contract
The visitor sees the existing dark exit, YOU WERE ASKED TO LEAVE. and Trespass again? No hint of the secret. Only deliberate button activation initiates the encounter. Passive scrolling continues to the normal footer. Tung enters from the right, strikes the same area three times with an unmistakable pause and recoil between hits, opens a real visual hole on the third strike, reaches through it with the free hand, grabs the first-person viewpoint and pulls the visitor through into darkness. Reset to home only after the grab completes. No literal device damage, real camera or user data involved. The three knocks are the TUNG... TUNG... TUNG rhythm, not a new spoken line or music track.

## Proposed timeline (tunable after animatic)
| Time (s) | Beat | Visible result |
|---|---|---|
| 0–0.90 | entrance, eye contact, raise bat | recognizable silhouette and a readable wind-up |
| 0.90 | hit 1 | small local fracture; glass remains intact |
| 0.90–2.10 | withdraw, inspect, re-cock | existing cracks remain stationary; quiet pause |
| 2.10 | hit 2 | cracks extend from previous damage; small loose splinters, no passable hole |
| 2.10–3.40 | recoil, stare, stronger wind-up | all previous damage remains; distinct pause |
| 3.40–4.50 | hit 3, breach, withdraw bat | irregular polygonal opening; detached pieces tumble out; reveal Tung behind it |
| 4.50–5.65 | free hand reaches through | hand/forearm cross the glass plane, fingers open and approach camera |
| 5.65–6.25 | grip and pull | finger curl and viewpoint acceleration, occlusion by palm/fingers |
| 6.25–6.50 | dark/reset | one home navigation after grab, restore opening and focus |

The precise timing is a proposed starting point, not a locked performance specification. No repeated full-screen flashes, no damage outside the fictional site.

## Roadmap and review gates
### D07.3g0 — isolate and baseline
- Add a private/unlisted standalone finale development harness on a feature branch, with replay, frame scrubbing, pause and optional debug joint/fracture views. Do not ship these controls in visitor UI. Pin reference at 35d2596 and compare approved scene/audio files against it; freeze shared scene-audio.mjs, huss-sound.mjs, feed.mjs, pork.mjs, road.mjs and their assets.
- Put new implementation in finale-only modules and scoped stylesheet rather than modifying road.css or other scene controllers. Preserve previous version as rollback until owner approves. If branch preview is not configured, review the isolated harness via available preview mechanism; do not claim deployment or device testing without evidence.
- Gate: existing audio, earlier scenes and both footer/reset branches remain intact; baseline clip recorded when test environment permits.

### D07.3g1 — character performance / three strikes
- Extend existing explicit shoulder/grip/tip geometry and single requestAnimationFrame clock into three independent wind-up, contact, recoil and hold cycles. Each hit has its own pose and increasing strength; keep the same approximate contact region to justify cumulative damage. Keep Tung recognizable, with one attached bat and planted/coherent body motion; no excessive PNG zoom.
- Use a fixed normalized impact anchor near the centre and a responsive pose solver. Debug shoulder, wrist, bat tip and glass-plane intersection. Validate at mobile/desktop sizes and use real frame captures at anticipation, contact and recoil.
- Gate: three unmistakable contacts, two readable pauses, no disconnected bat or offscreen/clamped contact. Owner approves motion before adding fracture effects.

### D07.3g2 — persistent glass and physical breach
- Separate the scene behind glass, the glass surface, loose fragments and front-of-glass effects. Maintain deterministic fracture geometry (normalized polygon graph / seed), with 0, 1, 2, 3 damage states; advance only on true contact events. Hit one adds short radial cracks; hit two grows branches from existing network; hit three removes a connected cluster of polygons to form an irregular aperture. The intact shards remain in place and retain earlier crack lines.
- Use a canvas compositing cutout or SVG even-odd mask to remove actual glass coverage in the aperture; ensure transparency reveals the character/environment behind it, not a black circle. Bevel highlights and slight edge shadow communicate thickness. Loose fragments have seeded motion with gravity, rotation and depth; stop after leaving viewport. Avoid cracks drawn across the open hole.
- Gate: screenshots before and after each contact prove cumulative damage, third-hit-only breach, real jagged opening, responsive composition and no full-screen strobe.

### D07.3g3 — reach through the hole
- Existing source cutout does not provide a convincing forward-facing open palm, separate fingers or concealed arm texture. Prototype shoulder/elbow/wrist paths and glass-plane crossing in the harness. Build layered forearm, palm, thumb and finger geometry or use a small articulated 3D hand if a 2D source-derived rig cannot pass visual review. Preserve the original character's proportions, wood grain and colour; no floating hand or duplicated limb. Any new generated or externally sourced character artwork/model requires explicit approval and provenance review; do not assume rights are cleared.
- Hand begins behind glass, passes through the exact aperture, becomes larger in perspective as it approaches the camera. Split rear/foreground rendering using the aperture mask and depth transition, retain foreground glass edge occlusion on portions still behind the plane. Fingers open then close around viewpoint. Bat is lowered and remains attached to the other hand.
- Gate: review side-by-side keyframes for behind-glass, crossing, reach and grip; credible depth and attached wrist, no clipping through intact glass, no oversized flat palm simply scaling.

### D07.3g4 — grab, sound and reset
- Use the existing shared unlocked context without modifying it. Finale-local cue scheduling uses the same timeline contact IDs as damage events; three distinct impacts in rhythm, increasing fracture texture, silence between, third-hit shatter and short grab/pull cue. Use current source-independent procedural sound generation or approved local assets, no new global mute/reset state. Keep levels controlled and mute respected.
- Hand occludes viewport as camera is pulled toward opening; avoid a premature blackout or abrupt reload before grip. One reset after the grab, using existing return-home session marker and scroll-restoration logic; retain intentional sound preference and previously completed confrontation history.
- Ensure reduced-motion static/sequential alternative (no shake, rapid motion or flashing; easy cancellation); retain Escape and accessible focus restoration; no input or scroll trap. Cancel RAF, scheduled sounds, timers and temporary layers on cancellation, pagehide, navigation, visibility change and media-query change. Double taps cannot start a second instance.
- Gate: synchronized contact, fracture and sound; exactly three strikes and one reset; passive scrolling never activates secret.

### D07.3g5 — regression, device review and release
- Run pure pose endpoint and fracture topology tests, then browser runtime checks with deterministic clock, resize, rapid clicks, backgrounding, Escape, reduced motion, muted/unmuted, audio unlock and repeated traversal. Test home, cast and now. Inspect actual frame captures and verify iPhone Safari (portrait, landscape) plus desktop browsers; record all three hits and grab, including sound. Geometry tests alone do not certify animation quality.
- Confirm no changes to HUSS, John Pork, pond, confrontation, sign/road sequence or audio2 shared module; compare media hashes and protected files to baseline. Check browser console, no lingering overlay or audio, correct reset, footer accessibility and normal scroll.
- Obtain owner approval at each visual gate before publishing finale integration; preserve rollback and check deployment status separately. If runtime or device testing is blocked, explicitly report it and keep that gate unverified. D08 begins only after acceptance.

## Proposed technical architecture
Use one finale-scoped timeline and independent layers: environment/character -> rear arm and bat -> persistent glass with cutout -> emerging forearm/hand -> shards -> hand occlusion/blackout. Prefer deterministic manual-frame rendering over competing CSS timeouts. Contact events are idempotent and must survive slow frames without emitting all three sounds at once; if a tab is hidden, cancel rather than catch up. Use a fixed viewport overlay only after button click; no global DOM capture, fake permission prompt, physical device control or navigation trap. Preload only required local assets. Limit device-pixel-ratio, polygon count and offscreen work to keep mobile performance acceptable. Start with source-derived 2.5D and escalate the hand rig only if the animatic proves it necessary.

## Definition of done
- Three distinct contact/recoil cycles, persistent damage, actual third-hit opening, believable hand crossing and grab before reset.
- No detached limbs, duplicate bat, premature reset, disappearing cracks, cracks across hole or hand clipping through intact glass.
- Approved earlier experience and audio2 remain unchanged. Both interaction branches work, accessibility and cleanup verified.
- Actual mobile/desktop visual and audible review, owner acceptance, confirmed deployment before D08.


## D07.3g0 — isolated lab implementation
Feature branch rot67-tung-breach only. Standalone lab under dev/tung-breach/ with deterministic existing-pose playback, timeline scrubbing, frame stepping, viewport presets, debug joint and glass toggles; separate planned timeline (not animated). Portable offline HTML included. Protected runtime and media blob comparisons passed (16 of 16). Pure timeline assertions passed (19). No runtime or asset modifications. Browser playback, baseline recording, and branch deployment remain unverified. G1 is next after lab review.


## D07.3g1 — three strikes (implemented in isolated lab; visual approval pending)
Added a 4.50s three-strike pose mode; contact times 0.90, 2.10, 3.40s, explicit stationary pauses, body-offset and arm/bat polar interpolation, escalating projection and exact common contact. Retained baseline and full timing reference. Glass disabled for new motion mode; no breach/reach/reset/sound work in this pass. 3157 pose samples, 21 exact contacts, 14 stationary pauses and 8 counter boundaries passed. Existing cutout/masks approximate; no browser visual certification. Only development files and this documentation changed. Main and audio remain untouched. G2 only after motion review.


## D07.3g2 — persistent glass and third-hit opening (isolated lab)
Default mode G2 combines the unchanged G1 pose engine with one deterministic normalized glass mesh: 140 crack segments, four damage states, 26 central cells removed only at 3.40s. First hit adds local fractures; second extends the same network and sheds seven small surface splinters; third adds outer branches and removes the connected 26-cell centre, yielding a transparent jagged aperture rather than a black disc. Canvas destination-out erases the surface and all interior cracks; rim highlights remain outside. The removed polygons themselves fall using time-derived gravity, rotation and perspective; no accumulating nodes, no animation state dependent on seek direction. G1 and old baseline modes retained. Debug guides outline the opening; glass toggle exposes the unchanged character motion. 4687 pure assertions across seven viewport sizes, including exact union area, non-self-intersecting boundary, persistent edge IDs, hit-state boundaries, bounds and 3976 valid debris samples. No audio, grab, reset or production files modified. Visual/browser review and branch deployment remain unverified; G1 visual gate also not independently verified. G3 remains next after review.


## D07.3g3 — reach through the breach (isolated lab prototype)
Default G3 mode retains G1 motion and G2 glass; after 4.50s the bat remains lowered and the free arm raises. Reconstruct the exposed torso from adjacent source texture and replace the resting free arm with a procedurally shaded projected shoulder/elbow/wrist rig, palm polygon, four two-joint fingers and thumb. Split every limb segment and palm polygon at the glass plane into rear and front rendering layers, allowing the hand to emerge through the same G2 polygon aperture. The 5.65s endpoint is an open-hand reach only. No grip, camera pull, sound, navigation or shared-controller changes. 812 pose samples across seven viewport sizes, 742 plane-intersection checks and 37599 numeric assertions; minimum tested centreline/radius clearance 0.1034 normalized short-side units. Geometry is code-drawn 2.5D, not a photorealistic mesh; source texture seam, perspective and movement need real visual review. No new externally sourced or generated art. Branch deployment and browser/device rendering unverified; G4 remains pending.


## D07.3g4 — complete encounter / grab, pull and cue pass (lab only)
Added default 6.50s full-encounter mode. G1/G2/G3 modes retained. After the original open reach, digits close around the viewpoint (5.65–5.89s); projected palm approaches the optical plane and the scene/glass pull toward it with a bounded foreground occlusion (5.89–6.25s). Blackout precedes one simulated return at 6.50s. No actual navigation or session mutation in the development lab; production home marker, focus, reduced-motion alternative and shared-context integration remain G5 integration gates. Lab-local audio is opt-in via Play with checkbox enabled, synthesizes three distinct knocks at 0.90/2.10/3.40s with increasing impact strength and third-hit glass texture, plus pull cue at 5.89s. Cues triggered by timeline crossing only, idempotent per run, no sound during scrub, pause/mute/pagehide stop active nodes, no global audio state edits. 282 pure timeline, cue-crossing and synthetic grip endpoint assertions (not browser rendering or actual-source pixel validation). Actual hand realism, auditory playback, device rendering and deployment remain unverified. Existing production modules, media and live main untouched. G5 is next: review, refine, integrate and regression test before main release.
