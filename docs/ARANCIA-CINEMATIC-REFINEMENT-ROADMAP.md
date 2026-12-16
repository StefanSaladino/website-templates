# ARANCIA — cinematic refinement roadmap

> **Historical plan.** The owner has superseded the serving direction with the [locked stream-follow rebuild roadmap (S00–S07)](ARANCIA-STREAM-FOLLOW-ROADMAP.md). Preserve this R-series work as the rollback/reference; do not implement further old pour or coastal refinements in place of the S-series.

**Status:** Proposed implementation plan; R00 baseline preparation.  
**Baseline:** `12e891bef6873c5011ca81282ea0c7db5dbd117a` (D3 four-stop draft, refreshed entry).  
**Scope:** Unlisted `previews/arancia/pour/` only. The published gallery, shared reference assets, and original A04.1 remain unchanged.  
**Companion:** [Animation implementation guide](ARANCIA-ANIMATION-GUIDE.md) and [technical checkpoint history](../previews/arancia/pour/CHECKPOINTS.md).

## Objective and review findings

The technical prototype now connects all four resting states: chilled can, upright can, filled highball, and Cefalù. The validated parcel/rigid-body pipeline, offline media and scroll controller are valuable infrastructure, but automated success does not establish photorealism or cinematic quality.

The December 15 phone review identifies a quality drop from the original product reveal to the serving sequence. Approximate recording ranges are observations, not animation timestamps:
- 0–5 s: condensation is a relatively strong sequence; droplet reads metallic, impact and reformation need optical continuity.
- 11–21 s: the can moves without sufficient weight, ice reads as glowing angular rocks, the highball lacks realistic optical depth, the jet is too uniform, framing is static and final glass is too small/off-centre.
- 22–27 s: expanding splash reads as sharp glass; underwater lighting looks artificial and the transition feels like a scene change rather than one camera journey.
- The ending photograph is more authentic than the synthetic underwater environment. Preserve the actual coastline and original can artwork.
Desktop observations remain to be captured during R00. Do not claim these mobile findings generalize to all devices without review.

**Creative benchmark:** a premium Italian beverage commercial that happens to be interactive. The visitor follows an identifiable physical object and camera, rather than a succession of unrelated video clips.

## Non-negotiable experience contract

1. Keep four stable destinations. A fresh deliberate scroll gesture, swipe, keyboard action, or corresponding button starts exactly one transition on its own clock. No scroll scrubbing, autoplay between resting points, jump cuts, duplicate objects during dissolves, or stale callbacks.
2. Preserve the approved artwork, font system, original cream/burgundy identity (studio burgundy #610e13), real Cefalù photography, accessible live HTML text and bilingual controls.
3. Keep the original orange-to-can choreography unless a specific approved optical correction requires a new render. No unrelated redesign, decorative arrows, generic UI cards, CSS-drawn product or water, generated replacement photography, or new stock assets without approval.
4. Maintain physical continuity in world coordinates. Camera and objects have separate transforms. New camera framing must not move the nozzle or glass in the simulation; changing actual world geometry or motion invalidates its affected cache.
5. Maintain responsive composition, not just responsive resizing. Portrait and landscape are reviewed as separate compositions of the same scene.
6. Do not remove a working fallback to make the preferred playback path appear better. Retain reduced motion, pause/skip/replay, language changes, accessible focus, reverse navigation and restoration. A reverse gesture returns to a stable plate, not time-reversed gravity.
7. Review every phase in the actual website. Standalone frames, clips, tests and simulations are diagnostic artifacts, not replacements for the experience. Technical pass + visual approval are separate gates.
8. No publishing to `templates/arancia/`, gallery listing, or changes to shared reference CSS/media. Promotion to unlisted draft only after checkpoint gates; gallery requires explicit user approval.

## Current source map and recommended stack

| Layer | Current source | Refinement approach |
|---|---|---|
| Original reveal and pool | templates/arancia/source/scene.cpp, pool.cpp, serve.cpp | Read-only visual benchmark; new optical pass in preview-specific source only |
| Dry lift / highball | previews/arancia/pour/source/dry-lift.cpp, prepare-ice.py | Separate world-space pose, camera, optical geometry |
| Fluid cache | register-pour.py, coupled-pour.py, register_pour_import.py | Python 3.12, NumPy/SciPy, MuJoCo rigid bodies + conservative liquid parcels; re-register only when affected |
| Product optics | integrated-pour.cpp, pack-pour-cache.py | Existing native C++17/OpenMP baseline; test physically based alternative in R02 before full rendering |
| Reference materials | templates/arancia/rossa.webp; calibrated glass reference in existing asset history; templates/arancia/source/calibrate-glass.py | Real artwork, physically dimensioned reusable geometry; no unapproved asset substitution |
| Higher-fidelity rendering candidate | Blender/Cycles (existing guide specifies Blender 4.2.22), Python | Offline path tracing, explicit glass volumes/refraction, lighting and render layers; select only after matched still comparison. Use the version actually available and pin it in the chosen build manifest |
| Coastal scene | previews/arancia/pour/sea.js, source/sea-d3.cjs | WebGL2/GLSL, camera and liquid surface; retain real photograph. Same scene generates inline portrait/landscape fallbacks |
| Encoding | source/build-integrated-pour.sh, FFmpeg, FFprobe, WebP | Native 48 fps master and 24 fps fallback; no decoder seam inside serving. Validate final plate and fallback crops |
| Runtime | index.html, preview.css, condensation.js | Plain JS, native scroll, rAF, DOM, canvas, inline media; maintain validated resize/gesture guards |
| Validation | source/test-coast-d3.mjs, audit-coast-opening.mjs, audit-serving-runtime.mjs | Node 22/Playwright Chromium/WebKit, range server, automated comparisons plus device review |

The current ice hulls are six simplified convex proxies and the fluid system is a parcel/film/rigid-body approximation, not a full photorealistic free-surface solution. Retain them for physically consistent motion and volume where possible; improve render geometry independently. Do not make exaggerated claims about simulation fidelity. If a higher-fidelity surface reconstruction or path-traced shot is necessary, constrain it to the offending sequence and prove the handoffs first.

## Work order and checkpoint protocol

| ID | Deliverable | Dependency | Initial status |
|---|---|---|---|
| R00 | Locked baseline, shot board, references, metrics and renderer comparison plan | D3 draft | Not started |
| R01 | Cinematography and responsive composition | R00 | Not started |
| R02 | Photorealistic product materials and lighting | R01 approved framing | Not started |
| R03 | Serving choreography, weight and fluid presentation | R01–R02 | Not started |
| R04 | Continuous liquid-to-ocean transformation | R03 final glass | Not started |
| R05 | Underwater realism and coastal emergence | R04 | Not started |
| R06 | Full experience regression, performance and art direction | R01–R05 | Not started |

Each phase has a reviewable output, not a promise to render the entire animation immediately. Branch from the approved predecessor, one bounded change at a time. Record input commit, build flags, tool versions, cache identity, source-frame timestamps, media manifest, review images, test results, known limitations, and approval state. Keep expensive jobs on isolated branches; do not push documentation into a branch while a workflow is preparing a media commit. Recovery jobs must verify source identity and restore exact tested artifacts without force pushing. Where possible keep the previous approved preview assets available for rollback.

### R00 — lock the baseline and define the visual target

**Tasks**
- Verify current main commit and four-stop deployed preview. Compare to A04.1 and gallery reference using the same viewport and playback path. Preserve immutable D3 assets/source; capture hashes and lengths of serving film, sheets, plate, both sea films and controller.
- Capture full in-page desktop and phone recordings; additionally capture stills at upright rest, lift initiation, tilted can before emission, first contact, half-full, last drop, can withdrawal, settled glass, wave opening, underwater, emergence and coast rest. Note actual mode (native video, fallback sheets, WebGL or film) and exact viewport.
- Obtain or reuse approved real highball/ice reference and original artwork. Record reference provenance, target material properties, lighting direction and design language. Use frame pairs from original product reveal as contrast/lighting baseline. No assumption that one photo fully defines 3D geometry.
- Create a shot board with camera position, focal length or equivalent field-of-view, focal target, screen-space bounding boxes, world transforms, timing curve, lighting, intended focal object, DOM text safe area, and handoff state. Include portrait and landscape variants.
- Establish baseline file sizes, resource requests, decoded frame cadence, total transition times, error and fallback behaviour; capture actual device playback separately from CI.
- Define the still comparison: dry glass with ice; half-filled glass with jet; filled highball. Render small representative stills using current C++ optics and a candidate physically based renderer. Do not commit to a production engine until R02 comparison. R00 records references and requirements, not a speculative full engine rewrite.

**Deliverables / gate:** baseline manifest, contact board, annotated review, shot plan, reproducible commands and explicit list of remaining visual problems; user can compare the same states on desktop/mobile. No asset swap in R00.

### R01 — cinematography, camera and composition

**Intent:** Restore the premium editorial framing and give the serving ritual an intentional camera progression. The filled glass becomes the visual subject, rather than the small object left at the right of an empty stage.

**Implementation**
- Refactor dry/serving pose representation so physical can/glass positions, rotation/pivot, camera framing, light and screen projection are independently specified. Preserve the exact upright frame at t=0 and existing floor contact. Export per-frame camera matrices or equivalent transform manifest, nozzle world coordinates, glass centre/rim/foot and safe bounds.
- Block the motion in simple proxy renders: beat 1 base releases from table; beat 2 arc of lift and visible glass entrance; beat 3 camera approaches as can tilts; beat 4 motivated slow push-in during flow; beat 5 can exits, composition settles on a larger central hero glass. Use camera motion and depth, not a CSS zoom of an old clip or pan of a screenshot.
- Treat timing as provisional. A short held beat at impact/withdrawal may help, but no automatic advance after filled glass. Do not time-remap the physical cache until R03 determines whether world timing changes.
- Establish distinct portrait/landscape safe areas for text and controls. On small phones, glass should dominate available visual stage while retaining full rim and foot and breathing room. On desktop balance type and product; keep focus on product rather than unused negative space.
- Build 5–8 blocking keyframes and a short low-res motion test, then show it inline in an isolated preview. Keep the old pour until the new scene joins cleanly; temporary proxy may stop at dry pose for review, clearly marked.
- If camera changes are projection-only, reuse physical cache after confirming projection registration. If nozzle/glass world pose changes, flag R03 re-registration/re-simulation; never attach an old screen-space jet to a different position.

**Acceptance:** exact start registration, no clipping of label/rim/foot at 1366×768, 390×844, 844×390, 320×568; no text overlap; improved filled-glass prominence and intentional camera path judged from paired in-page frames. No visible pose jump or hard cut. User approves shot blocking before expensive optics work.

### R02 — materials, lighting and photorealism

**Intent:** Match the original label and can quality; stop the ice reading as glowing stones and the glass reading as flat transparent shapes.

**Implementation**
- Build matched stills at R01-approved camera poses (empty iced glass, half-filled, final filled). Compare native C++ improved ray model with a small Blender/Cycles scene if needed. Same can label, glass dimensions, ice silhouettes, light positions and output color management. Evaluate visual realism, render time, consistency, dependency complexity and seamless opening plate. Choose the least complex renderer that actually meets quality; document decision.
- Use a proper hollow highball with wall thickness, curved rim, heavy transparent base, correct internal/external normals and plausible glass IOR (~1.45–1.52 as starting reference, not exact material measurement). Add subtle imperfections, highlights from actual scene lights, layered transmission and contact shadow. Avoid painted white outlines.
- Give render ice slightly bevelled irregular geometry, internal inclusions/fractures, weak roughness and real thickness/refraction. Use physically plausible absorption and translucency; don't make ice uniformly frosted, opaque, glowing or tinted pink. Maintain proxy/body correspondence so ice can move naturally later.
- Model liquid as a separate transparent absorbing volume (water-like IOR starting around 1.33), with optical path-dependent tint and surface meniscus. Preserve view through submerged ice and credible specular highlights. Add bubbles or foam only where plausible, not opaque orange fill mask.
- Keep original label mapping, can proportions and metallic material. Rebuild key/fill/rim lights to give glass depth while matching the original warm set and exact contact shadow at rest. Lock exposure, transfer function and color reference; avoid automatic exposure changes.
- Refine condensation droplet and impact in a preview-only optical study: transparent refracting bead with internal highlight rather than opaque chrome, plausible merging liquid and matching can reformation. Preserve original choreography and artwork. If a matching improvement cannot be achieved without degrading opening, hold the old opening and log remaining limitation.
- Use small still samples and representative crop comparisons first; render a short 0.5–1 s optical motion sample only after still approval. Check temporal stability (sparkle noise, denoising flicker, refraction popping).

**Acceptance:** ice reads as clear irregular ice, not rocks; glass rim/foot visibly have thickness and coherent reflections; drink remains translucent and label faithful; no visible material snap; paired stills and motion sample approved before full-quality animation. No reliance on subjective numeric scores as sole gate.

### R03 — serving movement and fluid interaction

**Intent:** A physically motivated serving ritual with believable inertia, first impact, fluid flow, fill, withdrawal and cinematic pacing.

**Implementation**
- Design C1-continuous or smoother pose curves with staged acceleration/deceleration, a brief lift before major tilt, natural rotation around meaningful pivot, measured pause/taper and deliberate return/withdrawal. Maintain shadow separation and stable can silhouette. Avoid uniform interpolation or apparent teleport.
- Re-export actual nozzle transform per simulation step if world pose/timing changed. Re-register finite aperture relative to current glass and six ice bodies. Preserve simulation time independently of rendering fps. Reuse D2b only where world pose/timing/units are compatible.
- Run fixed-step dynamics and conservation checks. If changing fluid model, compare with previous 200 mL run (zero recorded escape in baseline), track emitted, pooled, airborne and escaped volumes, collision outcomes, rigid-body stability, waterline and initial overlap. For a 200 mL target, aim for 199–201 mL emitted and physically credible high retention; document any deliberate spill rather than hiding it. Keep maximum accounting residual within validated tolerance for the chosen model.
- Reconstruct coherent liquid surface/jet from physical parcels or a validated mesh/surface solver. Match stream to moving nozzle, accelerate/thin under gravity, add gentle breakup and turbulence at impact, wet ice surfaces, local ripples, restrained carbonation, bubbles and meniscus. Use actual positions/velocities where possible. Keep ice contact forces and buoyancy coherent with fill and avoid instant jumps at first flow.
- Taper to final drops before moving can away; camera follows attention to highball. Hold a convincing filled glass with stable final pose; optional subtle looping carbonation must not alter coastal starting geometry or start next movement.
- Use review clips at dry lift, first impact and final cutoff. After visual approval, render one continuous 48 fps master and 24 fps fallback, plus exact final plate. Recompute frame counts/timestamps from new duration instead of hard-coding 445/223 if timing changes. Ensure alternate media samples the same timeline.

**Acceptance:** visually motivated weight and timing; no disconnected jet, hovering droplets, excessive foam, ice interpenetration, fill discontinuity or can clipping; documented physics results; single logical playback sequence with exact opening and filled-glass handoff. User reviews actual in-page serving section.

### R04 — coherent liquid-to-ocean transformation

**Intent:** Camera approaches the liquid, crosses a genuine deforming water interface and continues into the sea; the effect should not resemble a crown of broken glass or an unrelated video.

**Implementation**
- Start from the approved R03 last plate and responsive world-to-screen registration. Derive rim/foot, glass bounds, surface height and camera state from exported metadata, not hand-tuned screenshot coordinates. Extend D3's verified viewport-resampled opening texture mechanism.
- Reblock the transition in 5–7 keyframes: stable highball; gradual camera approach toward meniscus; surface deformation and continuous forward move; liquid envelops lens; submerged view with retained amber light; color and scale shift to real Mediterranean water; rising toward actual shoreline. Keep one camera coordinate convention and optical direction. Begin only on new deliberate gesture.
- Prototype a smooth temporally coherent liquid surface (continuous normals, thickness, refraction, Fresnel, gravity-inspired motion and restrained droplets). Evaluate deforming mesh / signed-distance or surface reconstruction approach against current shader crown. Avoid hard silhouette spikes, glass-like facets and alpha pileup. No CSS art, generic wipe or cut to unrelated stock video.
- Design the color transition through absorption and transmitted light, not an abrupt amber-to-blue switch. Retain momentum and focal continuity through lens crossing; avoid fading between incompatible cameras.
- Build short diagnostic surface crossing at low resolution, compare both portrait and landscape in the page. If the live shader can't match quality at practical cost, bake the same scene offline and use responsive inline media without changing the scroll contract. Choose based on actual performance and consistency, not preferred technology.
- Export exact opening/final states and regenerate both fallback films with the same source and actual held glass. Account for crop/scale in film placement; validate recorded opening against live and held plate. No reuse of D3's old fallback films when shader/camera/plate changes.

**Acceptance:** first-frame continuity on all four viewports (existing visual audit thresholds mean absolute RGB <3.5, fraction over 15 <2.5% in comparison region; adapt ROI to new geometry rather than relaxing limits); no visible jump between plate and water, coherent liquid surface and lens crossing; actual animated path required in tests, not just photographic fallback. User visually approves in-page.

### R05 — underwater realism and emergence

**Intent:** Make underwater lighting and the emergence feel like part of the actual Cefalù scene rather than synthetic imagery placed before a photograph.

**Implementation**
- Preserve the original Cefalù photo and horizon/shoreline. Derive water color and highlights from its actual pixels and existing grade. Design consistent sun direction, depth attenuation, restrained volumetric scattering, physically motivated caustic patterns, bubbles with buoyant motion, and underwater perspective.
- Add coherent camera pitch/rise through refracting waterline with plausible wet-lens details and scale changes. Avoid abrupt camera tilt, full-screen noisy overlays, oversaturated cyan, or fake distant geometry. Keep shoreline and architecture stationary; animate water region only where appropriate.
- Keep final copy and controls in DOM; reveal after camera settles. End on real coastal image with subtle water movement, no perpetual high-load rendering if static fallback or reduced motion is selected.
- Compare exit frame in both fallback films with WebGL and real photograph; verify no replacement coastal picture appears on mobile. Review actual device and desktop, record source/viewport.

**Acceptance:** visible continuity from water to real shoreline, believable underwater depth/light, stable horizon and architecture, readable final copy, no obvious reset or unrelated shot. Rendered and live alternatives agree; approved end-to-end motion.

### R06 — full cinematic audit, accessibility and delivery

**Implementation**
- Record complete experience from a cold load and warm cache on actual phone and desktop; test portrait, small phone and landscape. Compare to R00 baseline and original reference. Inspect one transition at a time then whole experience without pausing. Evaluate pacing, realism, coherent lighting, camera, object continuity, final composition, text and branding.
- Run four-stop navigation plus stress tests: 10-second rests, prolonged wheel momentum, touch release, forward/back, replay/restart, cancellation mid-motion, language changes during motion, rotation at each rest and during coast, visibility/resume, keyboard/focus, reduced-motion toggled during playback, media errors and WebGL loss.
- Extend tests to assert actual rendering paths and displayed pixels, not only state attributes. Force video, sheets, WebGL and coastal film separately; distinguish a real fallback test from a static photo contingency. Verify every media request and no 404/page errors. Measure native media cadence where supported; report unavailable counters, never assume browser rAF equals displayed frame rate.
- Re-run pixel registration at upright, dry/pour boundary if segmented offline, final serving plate and coastal first frame. Exact source-space matches wherever same state reused; encoded tolerance documented. Ensure color profile, frame/sample counts, poster, cache version, media names and responsive bounds match.
- Measure actual resource weights and network requests. Establish budgets from R00, target no unnecessary eager media fetches, lazy/warm upcoming shots, bounded decoded sheets/textures, release obsolete resources, smooth motion on target devices. If a larger asset is essential, document measured tradeoff and user approval. Real 48 fps source is not a promise of 48 fps device playback.
- Check accessibility: buttons and text contrast, visible focus, correct accessible region names, hidden/inert regions, language, equivalent keyboard path, reduced motion, meaningful photo credit. Respect mobile safe areas. Verify no UI arrows or unnecessary decoration.
- Promote the fully tested asset/controller set to unlisted draft, never gallery. Verify deployed HTML build marker and matching JS/media on fresh device load; record verified URL, commit, CI run and rollback commit. Only after user explicitly approves the full cinematic experience consider gallery promotion as separate task.

**Acceptance:** all required automated tests pass on exact deployed revision; real device/desktop visual review complete; no unresolved major visual issue or broken handoff; no new accessibility/performance regression; user explicitly approves. No fabricated pass when a tool or device is unavailable.

## Review packet and approval log

For each R-phase, provide: short in-page URL, exact commit, paired before/after stills, representative clip if useful, tested viewport/playback modes, measured continuity/performance, known limitations and explicit gate. Use the actual rendered assets, never an illustrative placeholder as proof. Keep a single changelog row per checkpoint:

| Checkpoint | Commit | Render/tests | Visual review | Decision |
|---|---|---|---|---|
| R00 | — | Pending | Pending | Not started |
| R01 | — | Pending | Pending | Not started |
| R02 | — | Pending | Pending | Not started |
| R03 | — | Pending | Pending | Not started |
| R04 | — | Pending | Pending | Not started |
| R05 | — | Pending | Pending | Not started |
| R06 | — | Pending | Pending | Not started |

**First action:** R00 baseline capture and shot board; then R01 camera blocking. Do not start a full fluid or coastal render until the prerequisite camera and optical reviews pass.