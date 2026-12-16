# ARANCIA — stream-follow serving rebuild (S00–S07)

**Direction and all phase scopes locked:** 2026-12-16, owner-approved stream-follow creative direction and execution order. Individual shots, materials and implementation results are not yet approved.  
**Rollback:** `fb992d74eb3063a57ee48c3f0700c6d03a00d4b4` — [R06 integrated preview](https://stefansaladino.github.io/website-templates/previews/arancia/pour/r05b.html).  
**Working branch:** `arancia-pour-rebuild`. New isolated route under `previews/arancia/pour/`.  
**Authority:** supersedes R01–R06's serving choreography and material-selection gates; the prior [refinement roadmap](ARANCIA-CINEMATIC-REFINEMENT-ROADMAP.md), [implementation guide](ARANCIA-ANIMATION-GUIDE.md) and checkpoint log remain historical engineering references, not authorization to repeat the old shot. No gallery promotion.

**Review build, December 16** — The integrated S04C and S05 candidate is in [s04.html](../previews/arancia/pour/s04.html) on this branch. Start at `?pour=1` to check the reformed can directly. [Reproduction, measurements and test record](ARANCIA-SERVING-REVIEW.md) cover the current implementation. The phase descriptions below are the original acceptance criteria. No gallery promotion or owner sign-off is implied.

## 1. Creative contract

The next gesture from the existing upright can triggers one uninterrupted serving shot. The actual ARANCIA can's pull tab opens visibly; the can lifts and tilts; liquid emerges from that physical opening; the camera follows the stream downward into the existing ice-filled highball; the stream continues to fill the glass; the can tapers and stops; the camera settles on a premium, full glass. Hold indefinitely. Only a **new deliberate gesture after the fill has completed** starts the coastal transition. No automatic chaining, scrolling through a video timeline, separate user gestures to advance internal shot beats, frozen slide montage, or arbitrary cut to a new clip.

Preserve the approved Rossa artwork (`templates/arancia/rossa.webp`), original can proportions and label, calibrated highball and its silhouette, cream/burgundy visual identity, original orange-to-can and condensation/reformation choreography, and actual Cefalù photo (`templates/arancia/cefalu.jpg`). Keep responsive live HTML copy, languages, controls and accessibility. Preserve older previews for rollback. No generated substitute beverage can, logo, glass, coastline or storyboard used as production media.

**New permission for supporting imagery:** simple generated images may be made only when a specific material asset is needed (e.g. isolated neutral ice microstructure or a small condensation surface detail). Record purpose, provenance, scale, color space, map interpretation and license/usage. Do not project an invented branded can or full photographed glass onto geometry. Prefer actual reference/physical optics; generated textures are optional, not a quota. An image is not a simulation, geometry, animation, or proof of final fidelity. Review it on the actual object in the scene. No CSS-drawn ice/liquid/can, no arbitrary stock replacement, no generic concept art.

## 2. Why the old result is not the target

R06 automated validation proves delivery/navigation, not photorealism. The prior native renderer uses approximate ray optics and screen-space parcel splats; its ice can read as glowing angular rocks, the stream can appear uniform or synthetic, and glass lacks believable optical depth. The earlier Cycles comparison had washed-out can artwork, overly reflective ice and distracting lighting. The older macro-to-coast shot enlarged a 512px plate and looked like a screen wipe; later versions improved it but do not define the new serving path. Do not simply repeat either material study or increase resolution of a poor renderer. The actual can lid was only an approximate projected open shape in the legacy native renderer; the new opening needs explicit animated tab and seal geometry.

## 3. One shot, one world

**Controlling clarification:** The camera follows the liquid, not the setup. Start on the can, visibly open it, tilt, establish the attached stream, travel downward alongside that stream, reveal the iced glass as the destination, continue filling, and settle on the full glass. Only a fresh gesture after the stable hold triggers Sicilia. Do not maintain a static wide view of the can and glass during the descent. The glass may be outside the opening camera gate; it is present in the same world and must enter naturally through camera travel, not a pop-in or a cut. Internal beats are not separate scroll events.

Provisional shot timings, to be approved with real blocking, not hard-coded final frame counts. Seconds are relative to the new gesture. Camera follows a physical emitter/stream/impact target, never a fabricated screen-space ribbon.

| Beat | Approx. seconds | Camera / visible action | Acceptance |
|---|---:|---|---|
| A — exact upright rest | 0.00–0.20 | Existing registered can and floor, no position change | No handoff snap or new product |
| B — opening | 0.20–0.90 | Subtle camera attention to actual lid; hinge/rivet and seal move, aperture opens | Recognizable mechanical pop; no pre-open emission |
| C — lift and tilt | 0.90–1.85 | Establish the source and clearance; destination exists beneath the camera gate; real pivot and contact shadow | Can, glass, aperture share world; no teleport |
| D — first flow | 1.85–2.25 | Enough time to read liquid leaving opening and heading to ice | Visible attached stream travels toward the destination; its leading edge and first contact follow actual or provisional trajectory timing |
| E — follow liquid | 2.25–3.65 | Continuous camera translation/tilt down the stream, can gradually leaves upper frame, ice enters focal region | Stream remains visible; no 2D zoom or hard cut; preserve source/destination relationship |
| F — fill | 3.65–7.00 | Camera eases into glass-dominant framing, flow persists, level rises, ice reacts | Real optical depth, retained liquid and coherent flow; no hidden state jump |
| G — cutoff and hero hold | 7.00–8.60 | Last drops; can withdraws above frame; glass settles in centered composition | No overflow unless explicitly approved; exact final plate; no automatic coastline |
| H — separate gesture | indefinite | Start next coastal transition from the approved held glass | Next gesture only, same source plate and responsive registration |

This is continuous playback of a coherent 3D scene, whether rendered offline or in-browser. Frames are samples of a single camera and physics timeline. Use portrait and landscape camera compositions of the same world. If distinct camera gates are needed, never alter simulation geometry to satisfy a crop. Keep readable stream, glass rim and safe copy areas. Avoid extreme macro zoom on low-resolution images.

## 3A. Locked original-production method (owner clarification, 2026-12-16)

**The approved orange split and splash are the visual benchmark, and their asset-led production method is the default for the serving rebuild.** This clarification takes precedence over any Blender-first language below. Do not replace that approach with a generic simulation or a sequence of generated pictures. The first Blender lid workflow (49811329074) failed because the packaged build lacks OpenImageDenoiser; no render was validated. It is retained only as an optional mechanical geometry study, not the default production path.

### Verified source audit

- `templates/arancia/fruit.webp` (1254 square, alpha): highly detailed, pre-lit blood-orange rind and leaf. `scene.cpp::orange` maps the fruit image and the cut-face region of the splash atlas to two separately moving projected sphere halves. The halves are actual calculated geometry, not two image crossfades.
- `templates/arancia/splash.webp` (1254 square, alpha): the cut fruit above and detailed orange-red liquid splash below. `scene.cpp::glass` samples the lower liquid atlas in advected cylindrical coordinates and combines it with thickness-dependent color, refraction of the actual background, strip reflections, Fresnel-style glints, entrained air and depth/coverage. **The atlas supplies photographic-looking fine detail; it does not supply the moving silhouette.**
- `templates/arancia/rossa.webp` (1024×1536): original cream/red branded pre-lit product image. `scene.cpp::package` samples it along the legacy asymmetric cylindrical profile with roll, local yaw and moving specular highlights. Preserve this mapping and baked detail rather than flattening it under unrelated lights.
- `scene.cpp::surface/tri` builds finely tessellated moving surfaces, derives normals, rasterizes depth-tested triangles against solid geometry; `meniscus/juice/fans/release/bead/spray` shape the liquid and detach droplets with coherent trajectories. `pool.cpp::pool/column/particles/water` applies related geometry and optical methods to the drop-to-can shot. These are art-directed analytic approximations, not a general-purpose Navier–Stokes solver; their excellent appearance is the benchmark, not a claim of exact physics.
- `source/build.sh` and `pool.sh` convert WebP assets to RGBA, build C++17/OpenMP at optimized settings, render 1152-square 60 fps source samples with shutter sampling, downsample to 960-square BT.709 H.264, and export higher-resolution terminal stills (1664/1408 square). `frames.sh` derives 30 fps 512px fallback sheets from that same timeline. Preserve the native render quality target rather than defaulting to 512px production proofs.

### Required serving application

1. **Asset first:** reuse the exact Rossa image and splash atlas. Establish the actual calibrated highball/ice reference and separately sample or create only missing isolated optical detail assets (clear ice interior, glass imperfections, detailed liquid if the existing atlas is insufficient). Confirm silhouette, lighting, alpha and resolution in the actual scene; no replacement logo, generic can, or full composite image.
2. **Geometry second:** use native camera-space/world-space transforms, tessellated surfaces, normals, depth ordering and registered aperture/contact geometry as in the original. For pull-tab and seal, build a discrete geometric mechanism, borrowing Blender geometry only if useful; composite/sample original can artwork with the native renderer. Preserve front-photo mapping, not generic 3D can shading.
3. **Optics third:** adapt the original atlas-driven surface shader to the stream (material coordinates advect with actual motion), retain analytic thickness, refraction, reflected strips, small bubbles and local impact sheet. Never use a warped still as the entire flow. Compare native untextured and asset-assisted variants at identical geometry, exposure and camera. For glass/ice use actual high-quality isolated imagery as calibrated detail, with geometric depth/refraction and wetness; retain body identities. Do not use uniformly emissive or heavily frosted hulls.
4. **Motion fourth:** retain a single stream-follow camera and continuous flow, then the held glass. Compute emission/contact/volume with registered physics, not a decorative fill mask. Physics guides the moving geometry; it cannot replace the art-direction and high-resolution material proof. Proceed now to a low-cost continuous camera-blocking proxy with the existing material R&D, which remains unapproved. Approval of the actual motion composition precedes physical simulation and final visual integration. No full-quality render until both motion and in-context optics pass their respective gates.
5. **Output:** target original source fidelity: 1152px/60 fps baseline, 960px delivered primary, exact high-resolution rest plate at least 1408px, 30fps fallback sampled from same source; any alternate frame rate/resolution must have a reviewed performance and quality reason. No browser enlargement of low-resolution proof media. The actual output and original split/pool frames must be compared at equal displayed size on desktop and phone.

The first S01 native proof isolates the existing atlas on a tessellated stream with actual Rossa art and calibrated dry glass. It is a material A/B experiment only, not solved motion, a finished lid, or an approved serving shot. Compare actual image quality before proceeding. Blender/Cycles remains a targeted comparison or geometry authoring tool, never a required engine switch.

## 4. Asset and software plan

- Source-of-truth physical units: metres in Blender/Cycles; explicit conversion from existing mm physics (x right, y toward viewer, z up) to Blender x right, y away, z up. Maintain a documented camera transform convention. Existing six calibrated ice hulls and highball dimensions (inner radius 31–33 mm, rim 137.445 mm, base 14.85 mm) are starting geometry, not a photorealistic render mesh. Preserve glass silhouette, thickness and base.
- Can: use original photo/label mapping and legacy profile meridian, including actual projected frontal artwork. Rear is unphotographed; minimize unsupported angles. Build visible brushed aluminium rim, scored seal panel, tab and pivot/rivet with genuine depth; aperture has a real interior. Export exact hinge and nozzle transform at every sample; tab is separate object. Never animate a painted black oval and call it opening.
- Glass: closed hollow lathe with physically credible normals, rim curvature, thick base, measured dimensions; dielectric IOR starting 1.48. Use bevelled irregular render ice corresponding to each calibrated collision body, not six glossy convex rocks. Subtle internal cracks/inclusions and weak roughness; use true transmission/refraction. Ice IOR starting 1.31; liquid ~1.333. Handle nested dielectric boundaries explicitly or document and visually validate approximations. Do not brighten ice by emission.
- Liquid: reconstruct a temporally coherent 3D jet/free surface with actual volume and velocity; start by proving a physical stream under the same lights and camera. Use tested MuJoCo/parcel data only where nozzle, trajectory, timings, glass and bodies match. If the new opening/tilt path changes emission, rerun fixed-step registration/dynamics, or compare a Blender Mantaflow/alternative mesh solver at controlled resolution. No 2D ribbon or purely cosmetic fill. Track emitted, airborne, retained, escaped and volume error separately. Target previous ~200 mL (199–201 mL emitted); verify fill height and freeboard, no pretend brim-full overflow. Use liquid absorption and restrained forward scattering; bubbles track coherent buoyant motion and actual wet surfaces. No generated footage as the pour.
- Lighting: lock the original warm burgundy set, match exact upright plate and floor, avoid rectangular glow at plate edges, preserve consistent exposure and color management. Use actual area lights and realistic reflections, warm transmission through blood-orange liquid, no over-saturated orange or blown ice. Separate render light geometry from collision geometry.
- Rendering: Native C++ asset-led rendering is the default; Blender/Cycles offline is a targeted comparison/geometry tool, not preapproved as production renderer. Pin actual Blender version, samples, denoiser, color transform and CPU/GPU settings. Compare improved native C++17/OpenMP renderer on matched camera and lighting if it can reach the target. Do not choose based only on speed or test counts. Use simple proxy blocking now, retaining material proofs as unapproved R&D, then a one-second contact/motion crop and in-context material approval before any full-quality render. Python 3.12/NumPy/SciPy/scikit-image/MuJoCo, Blender Python, FFmpeg/FFprobe, Node 22/Playwright Chromium/WebKit. Keep render/simulation tools off client.
- Delivery: continuous native 60 fps master (48 fps only if reviewed and justified) at sufficient source resolution for the approved macro, 30 fps alternate media/sheets with exactly the same timeline, codec-tested MP4/WebM where needed. Use responsive encodes/crops only after source fidelity approval; no enlargement of 512px macro. Export exact last source plate and all registration metadata; web controls remain real DOM. Track measured resource weights, decoding costs, device cadence, first-frame quality and memory; no promise of 48 fps device playback without measurement.

## 5. Locked phases and acceptance gates

**Execution order:** S00 → S01 R&D → S02 blocking → S03 flow/contact → S04 in-context visual integration → S05 Sicilia → S06 regression → S07 unlisted release. Each gate requires recorded evidence and owner visual approval where specified. Scope approval is not implementation approval. No further isolated static fill-polish loop before S02. Do not silently approve rejected materials; they are provisional inputs for the blocking proof only. Any necessary changes to the locked creative direction require explicit owner agreement.

### S00 — Baseline and rollback

- Retain the R06 preview and all approved original orange-split, splash, can-reformation and coastline assets. No gallery changes.
- Record hashes for the original source imagery and renderer, and the exact preserved upright-can boundary. Keep an inventory of isolated generated assets and their provenance, alpha, dimensions, intended use and prepared texture maps. Commit actual binary assets to the rebuild branch, verify hashes, and document reproducible conversion; no inaccessible local-only paths in the production build.
- Record why the old pour failed: fixed composition, synthetic angular ice, screen-space splats, inconsistent optics and poor macro resolution.

**Deliverable:** baseline manifest, defect register, asset inventory and rollback reference. **Gate:** originals unchanged; required source inputs available and reproducible before production rendering. The S04C build now has versioned source maps, a physical cache and a 70-file checksum inventory. See the linked test record for remaining review work.

### S01 — Asset and material R&D (retain, do not restart static polish)

- S01A: original branded can, native artwork mapping, real pull tab, rivet, scored seal, aperture and rolled metal rim; isolated lid image may inform metal detail but cannot replace mechanical geometry. Existing Blender diagnostic failed because its build lacks denoising; it is not an accepted production render.
- S01B–D: existing native image-led stream, ice, highball and fill studies remain useful material experiments, not accepted finals. The owner explicitly did not approve the static fill composition. Retain the six generated assets (ice, stream, lid, impact, carbonation, condensation) as separate, single-focus inputs; integrate only assets that visibly help. Do not use a composite splash or glass image as an animated scene. Preserve calibrated geometry; distinguish inferred photographic optics from measured transmission.
- Candidate materials may be used for S02 proxy framing. Do not block the blocking study on final materials, and do not spend another pass polishing a rejected static wide shot. Final material approval moves to S04, where assets are seen in the actual shot.

**Deliverable:** named source assets and material candidates, with closed/open mechanism proof where needed. **Gate for S02:** adequate provisional inputs and an explicit unresolved-issues list; no final material approval implied. **Final visual gate:** S04.

### S02 — Continuous stream-follow camera blocking

- Work in one shared scene with stable can, lid, aperture, glass, ice, floor and stream coordinate conventions. Author a continuous camera trajectory, a can transform, separate tab/seal transforms and provisional stream centerline/contact path. Camera starts exactly at existing upright rest; opening must read before tilt; no flow before opening.
- A: upright can and initial registered frame. B: visible tab and seal opening. C: lift/tilt starts. D: first attached liquid exits mouth. E: camera travels downward alongside the stream, can leaves the upper frame; the stream remains the subject. F: glass and ice enter view as the stream arrives. G: glass-focused composition with continuing flow and rising fill. H: taper/withdrawal and settled full-glass hero. Do not hold a wide composition across D–G. The glass is not a new shot or a translated image that pops into view.
- Produce 8 actual rendered key frames (6–8 if adjacent beats share a meaningful frame), plus one uninterrupted rough in-page motion proxy with the exact same timeline. Key frames alone do not approve motion. Render both portrait and landscape framing using the same world and timeline, without modifying physics for crop.
- Export timestamps, camera transforms/projections, can/tab/seal pose, nozzle, stream centerline, glass rim/foot and provisional first-contact/level data. Label proxy flow and fill as provisional. Test frame-to-frame trajectory continuity, visible stream tracking through descent, actual object entry and no unintended clipping. Camera descent must be measurable in scene space, not an enlarged static plate.
- One scroll starts A–H. Mid-animation repeated wheel/touch input cannot queue Sicilia. Hold on H indefinitely. Do not implement the coastal motion in this proof; a separate subsequent gesture can expose a diagnostic next-stage state only.

**Deliverable:** isolated S02 review route, rendered frames/contact sheet, uninterrupted motion proof, manifest, opening/ending frames and findings. **Gate:** owner approves the actual motion and both compositions: opening → tilt → stream → follow-down → contact → fill → settled glass. No S03 production physics before this approval.

### S03 — Stream-contact and fill timing

- Freeze approved S02 blocking; update the actual finite aperture and nozzle pose, including the tab/seal state. Register stream emission in world coordinates at simulation substeps, independent of camera and render frame rate. Rerun dynamics if emitter geometry/timing changes; reuse prior D2 cache only after compatibility checks.
- Solve or validate coherent gravity-driven trajectory, mass/velocity, thinning, local breakup, first impact against the actual ice, wetness/runoff, continuing flow, realistic ice reaction/buoyancy and rising free surface. Keep the stream attached to the can mouth at emission and visible during camera follow; no hidden cut, disconnected spout, decorative fill mask or fluid clipping through glass. Establish safe freeboard.
- Record emitted, airborne, pooled and escaped volume over time. Target 199–201 mL emitted; reconcile conservation using a stated, validated numerical tolerance. Show any deliberate spill and get approval; baseline expected no spill. Validate aperture opening before emission, first-contact position/time, actual mass-driven waterline, collision stability, cutoff and final settling. Use the old ~123.51 mm final level only if the updated physical geometry and volume actually reproduce it.
- Render representative close-up motion of first flow, impact, continued filling and cutoff in the approved camera path. Any substantial change to S02 camera path returns for blocking approval.

**Deliverable:** versioned physical cache, registration manifest, conservation and collision report, short rendered motion clips plus continuous lower-cost serving preview. **Gate:** owner approves plausible flow/contact/timing and glass filling; quantitative checks pass. No final render based only on conservation.

### S04 — Final visual integration

- Apply the original orange/splash asset-led methodology to the approved continuous shot: native custom tessellated surfaces, depth-tested geometry, original Rossa artwork, source-image detail advected with stream motion, transmission, depth, reflected strips, controlled highlights and shutter sampling. Use generated isolated textures as optical inputs, not precomposed footage.
- Finish lid mechanics, glass curvature/base, rounded and differentiated ice, actual contact/wetness, submerged ice clarity, warm blood-orange depth, meniscus, subtle condensation and restrained coherent carbonation. Remove pasted halos, angular glowing ice, frozen photo projections that break under camera motion, noisy/flat stream, excessive synthetic reflections and washed-out product label. Compare against original orange-split/splash at equal display size and at 100% crops, not merely against the previous pour.
- Approve representative in-context frames and moving crops before the full-quality render. Target 1152px/60 fps source, 960px delivered primary, high-res rest plate ≥1408px, 30 fps alternate from the same timeline; deviations require reviewed rationale. Render portrait and landscape gates of the same scene. Match first frame to prior upright can and export exact held glass plus camera/geometry metadata. No interpolation of disconnected stills, unrelated video cuts or automatic coastline.
- Integrate one uninterrupted serving shot in an isolated review route with live HTML controls and reduced-motion equivalent. The user must be able to watch the actual animation at website scale; a storyboard alone cannot pass S04.

**Deliverable:** full-quality source sequence, delivery encodes and alternate sheets, opening/final plates, in-page preview and original-quality comparisons. **Gate:** owner visually approves whole shot on desktop and mobile; actual materials meet the original animation standard; technical checks pass. No S05 final handoff from an unapproved glass.

### S05 — Sicilia transition (separate gesture)

- Start from the exact approved full-glass rest plate/camera, not an earlier R05B or S01 study. Re-register actual responsive glass bounds, foot, rim, liquid level and composition. Reuse the earlier coastal treatment only if its optics and geometry match; otherwise regenerate. Retain original Cefalù image, location identity, and overall warm-to-Mediterranean palette.
- Hold the glass indefinitely until a genuinely new scroll/gesture after the completed pour. Inertial scrolling, held input and queued events during filling must not trigger Sicilia. Keyboard/touch/button equivalents should also require a new action. No timer or automatic chaining.
- Make the drink-to-coast progression coherent with the existing cinematic language; no artificial blue screen wipe, jagged crown, unrelated video cut or low-resolution enlargement. Match first rendered frame at actual viewport scale to the held glass; settle on the original coastline. Generate responsive fallback media from the same approved scene with frame/timeline parity; preserve reverse navigation.

**Deliverable:** isolated integrated serving + Sicilia route, registered opening/rest plates, live and fallback media, handoff measurements and visual review. **Gate:** owner approves the coastline reveal and clean separate gesture on desktop/mobile; exact handoff and navigation tests pass.

### S06 — Full experience regression and delivery

- Test original orange split, splash, reformation and new serving path together. Cover desktop Chromium/WebKit, portrait, landscape/rotation, small mobile, reduced motion, touch/wheel/keyboard, language, forward/back/replay, repeated gestures, interruption, resize and focus/aria/inert state. Verify the four intended resting states and no automatic chain. Test actual browser media playback, not a silently substituted poster.
- Verify supported H.264/MP4 and VP9/WebM where needed, same master timeline/duration, frame count, decoded image fidelity and first/last plate registration. Log source/encoded dimensions, asset hashes, bytes, load/decode behavior and observed frame cadence. Audit memory/performance with cold/warm cache; no unsupported claims about real device frame rate.
- Review actual browser captures and owner device playback; no gallery release based solely on CI. If a visual change is needed, return to the relevant phase and repeat affected gates.

**Deliverable:** test matrix, actual capture clips/screenshots, resource/performance report, source/output hashes, known limitations and rollback. **Gate:** all required automated checks and real-device visual review, with no unresolved blocker.

### S07 — Unlisted draft release and sign-off

- Publish only the approved isolated rebuild preview to main, never the public gallery automatically. Verify expected deployment/build marker and actual media URLs, then run deployed route smoke tests on responsive viewports. Record exact commit, stable preview URL, artifact inventory, and rollback pointer.
- Preserve the old preview and original live template. A separate explicit owner approval is required to promote the rebuilt sequence into the public template gallery or replace its existing animation.

**Deliverable:** verified unlisted interactive website, release notes and rollback reference. **Gate:** owner final sign-off. Gallery promotion is outside this roadmap until separately authorized.

## 6. Current state and execution control

| Checkpoint | State |
|---|---|
| S00 | Frozen S03 physical cache and the three optical maps are now versioned. Input and delivery checksums are in `source/s06.sha256`. |
| S01A–D | Material R&D completed in several variants; lid diagnostic failed; no final visual approval |
| S02 | S02B motion direction approved by owner; workflow 49885520495 passed all six browser checks. Final visual materials remain provisional. |
| S03 | Simulation 49908282726 and native render 49910029832 passed; 517 cached states, 200 mL retained, zero simulated spill, first ice contact at 1.959 s. Both 259-frame/30 fps responsive motion proofs rendered and inspected; owner motion approval pending. S04 visual materials remain provisional. |
| S04 | S04C full shot, high-resolution hold and fallback sheets implemented. Visual review open. |
| S05 | Provisional coast transition registered against the S04C candidate. Re-bake if the glass changes. |
| S06 | See the [test record](ARANCIA-SERVING-REVIEW.md). Real-device playback review remains open. |
| S07 | Owner-private review build staged separately. Publishing to the main branch still requires visual approval. |

For every checkpoint record commit, input hashes, renderer version/flags, frame/camera/physics manifest where applicable, real review output/route, automated results, known flaws, visual decision and next step. Do not mark a phase passed just because a workflow succeeds. Do not create additional exploratory passes outside the locked scope to avoid the actual shot. Preserve original gallery and older previews. If a required gate fails, fix it within that phase or obtain approval for a documented scope change. No asset, rendering or website code is changed by this lock itself.

### Historical S03 review findings (2026-12-16)

- Simulation and render workflows passed. The 960 Hz parcel/rigid-body approximation retains 200 mL, reports zero escaped or airborne volume at final hold, final pool height 123.051 mm, and first impact at 1.959 s. These are model results, not measured real liquid.
- Native source frames show continuous aperture-to-glass framing, a stream reaching the upper ice region, changing ice pose, retained-volume filling and a settled glass. Current optical defects: diffuse longitudinal stream bands, flat gray lid and simplified tab, coarse/frosted angular ice, synthetic glass edges and base, overly bright orange volume, and minimal impact-sheet detail. Do not confuse numerical pass with approval of these appearances.
- S04 first visual deliverable should compare in-context texture-assisted surfaces at opening, first flow, contact, mid-fill and final hold at 1152 source resolution. Preserve the S02B camera and the S03 physical cache. Use the original Rossa and splash imagery, actual highball reference and separately supplied texture inputs only after their binary availability, provenance, and UV mapping have been verified. Test continuity of the reconstructed surface against registered parcels; no independent authored pour path. Keep generated textures out of the moving silhouette and do not bake a static highball photograph over moving ice bodies. No final full-length render or coast handoff until these material gates pass.
- S03 review packaging uses first and last decoded primary frames; both encoded films have 259 frames at 30 fps and duration 8.633 s (the last frame is sampled at 8.6 s). Interactive package is an isolated review, not a production publication. Owner review still required.
