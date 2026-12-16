# ARANCIA — stream-follow serving rebuild (S00–S07)

**Direction locked:** 2026-12-16, owner-approved creative direction; individual shots/materials are not yet approved.  
**Rollback:** `fb992d74eb3063a57ee48c3f0700c6d03a00d4b4` — [R06 integrated preview](https://stefansaladino.github.io/website-templates/previews/arancia/pour/r05b.html).  
**Working branch:** `arancia-pour-rebuild`. New isolated route under `previews/arancia/pour/`.  
**Authority:** supersedes R01–R06's serving choreography and material-selection gates; the prior [refinement roadmap](ARANCIA-CINEMATIC-REFINEMENT-ROADMAP.md), [implementation guide](ARANCIA-ANIMATION-GUIDE.md) and checkpoint log remain historical engineering references, not authorization to repeat the old shot. No gallery promotion.

## 1. Creative contract

The next gesture from the existing upright can triggers one uninterrupted serving shot. The actual ARANCIA can's pull tab opens visibly; the can lifts and tilts; liquid emerges from that physical opening; the camera follows the stream downward into the existing ice-filled highball; the stream continues to fill the glass; the can tapers and stops; the camera settles on a premium, full glass. Hold indefinitely. Only a **new deliberate gesture after the fill has completed** starts the coastal transition. No automatic chaining, scrolling through a video timeline, separate user gestures to advance internal shot beats, frozen slide montage, or arbitrary cut to a new clip.

Preserve the approved Rossa artwork (`templates/arancia/rossa.webp`), original can proportions and label, calibrated highball and its silhouette, cream/burgundy visual identity, original orange-to-can and condensation/reformation choreography, and actual Cefalù photo (`templates/arancia/cefalu.jpg`). Keep responsive live HTML copy, languages, controls and accessibility. Preserve older previews for rollback. No generated substitute beverage can, logo, glass, coastline or storyboard used as production media.

**New permission for supporting imagery:** simple generated images may be made only when a specific material asset is needed (e.g. isolated neutral ice microstructure or a small condensation surface detail). Record purpose, provenance, scale, color space, map interpretation and license/usage. Do not project an invented branded can or full photographed glass onto geometry. Prefer actual reference/physical optics; generated textures are optional, not a quota. An image is not a simulation, geometry, animation, or proof of final fidelity. Review it on the actual object in the scene. No CSS-drawn ice/liquid/can, no arbitrary stock replacement, no generic concept art.

## 2. Why the old result is not the target

R06 automated validation proves delivery/navigation, not photorealism. The prior native renderer uses approximate ray optics and screen-space parcel splats; its ice can read as glowing angular rocks, the stream can appear uniform or synthetic, and glass lacks believable optical depth. The earlier Cycles comparison had washed-out can artwork, overly reflective ice and distracting lighting. The older macro-to-coast shot enlarged a 512px plate and looked like a screen wipe; later versions improved it but do not define the new serving path. Do not simply repeat either material study or increase resolution of a poor renderer. The actual can lid was only an approximate projected open shape in the legacy native renderer; the new opening needs explicit animated tab and seal geometry.

## 3. One shot, one world

Provisional shot timings, to be approved with real blocking, not hard-coded final frame counts. Seconds are relative to the new gesture. Camera follows a physical emitter/stream/impact target, never a fabricated screen-space ribbon.

| Beat | Approx. seconds | Camera / visible action | Acceptance |
|---|---:|---|---|
| A — exact upright rest | 0.00–0.20 | Existing registered can and floor, no position change | No handoff snap or new product |
| B — opening | 0.20–0.90 | Subtle camera attention to actual lid; hinge/rivet and seal move, aperture opens | Recognizable mechanical pop; no pre-open emission |
| C — lift and tilt | 0.90–1.85 | Establish clearance and see destination glass beneath; real pivot and contact shadow | Can, glass, aperture share world; no teleport |
| D — first flow | 1.85–2.25 | Enough time to read liquid leaving opening and heading to ice | Visible attached stream and real first contact |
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
4. **Motion fourth:** retain a single stream-follow camera and continuous flow, then the held glass. Compute emission/contact/volume with registered physics, not a decorative fill mask. Physics guides the moving geometry; it cannot replace the art-direction and high-resolution material proof. Only after asset and optics approval proceed to short moving sample and full shot.
5. **Output:** target original source fidelity: 1152px/60 fps baseline, 960px delivered primary, exact high-resolution rest plate at least 1408px, 30fps fallback sampled from same source; any alternate frame rate/resolution must have a reviewed performance and quality reason. No browser enlargement of low-resolution proof media. The actual output and original split/pool frames must be compared at equal displayed size on desktop and phone.

The first S01 native proof isolates the existing atlas on a tessellated stream with actual Rossa art and calibrated dry glass. It is a material A/B experiment only, not solved motion, a finished lid, or an approved serving shot. Compare actual image quality before proceeding. Blender/Cycles remains a targeted comparison or geometry authoring tool, never a required engine switch.

## 4. Asset and software plan

- Source-of-truth physical units: metres in Blender/Cycles; explicit conversion from existing mm physics (x right, y toward viewer, z up) to Blender x right, y away, z up. Maintain a documented camera transform convention. Existing six calibrated ice hulls and highball dimensions (inner radius 31–33 mm, rim 137.445 mm, base 14.85 mm) are starting geometry, not a photorealistic render mesh. Preserve glass silhouette, thickness and base.
- Can: use original photo/label mapping and legacy profile meridian, including actual projected frontal artwork. Rear is unphotographed; minimize unsupported angles. Build visible brushed aluminium rim, scored seal panel, tab and pivot/rivet with genuine depth; aperture has a real interior. Export exact hinge and nozzle transform at every sample; tab is separate object. Never animate a painted black oval and call it opening.
- Glass: closed hollow lathe with physically credible normals, rim curvature, thick base, measured dimensions; dielectric IOR starting 1.48. Use bevelled irregular render ice corresponding to each calibrated collision body, not six glossy convex rocks. Subtle internal cracks/inclusions and weak roughness; use true transmission/refraction. Ice IOR starting 1.31; liquid ~1.333. Handle nested dielectric boundaries explicitly or document and visually validate approximations. Do not brighten ice by emission.
- Liquid: reconstruct a temporally coherent 3D jet/free surface with actual volume and velocity; start by proving a physical stream under the same lights and camera. Use tested MuJoCo/parcel data only where nozzle, trajectory, timings, glass and bodies match. If the new opening/tilt path changes emission, rerun fixed-step registration/dynamics, or compare a Blender Mantaflow/alternative mesh solver at controlled resolution. No 2D ribbon or purely cosmetic fill. Track emitted, airborne, retained, escaped and volume error separately. Target previous ~200 mL (199–201 mL emitted); verify fill height and freeboard, no pretend brim-full overflow. Use liquid absorption and restrained forward scattering; bubbles track coherent buoyant motion and actual wet surfaces. No generated footage as the pour.
- Lighting: lock the original warm burgundy set, match exact upright plate and floor, avoid rectangular glow at plate edges, preserve consistent exposure and color management. Use actual area lights and realistic reflections, warm transmission through blood-orange liquid, no over-saturated orange or blown ice. Separate render light geometry from collision geometry.
- Rendering: Native C++ asset-led rendering is the default; Blender/Cycles offline is a targeted comparison/geometry tool, not preapproved as production renderer. Pin actual Blender version, samples, denoiser, color transform and CPU/GPU settings. Compare improved native C++17/OpenMP renderer on matched camera and lighting if it can reach the target. Do not choose based only on speed or test counts. Use simple proxy blocking after material proof, then 1-second motion crop before any full render. Python 3.12/NumPy/SciPy/scikit-image/MuJoCo, Blender Python, FFmpeg/FFprobe, Node 22/Playwright Chromium/WebKit. Keep render/simulation tools off client.
- Delivery: continuous native 60 fps master (48 fps only if reviewed and justified) at sufficient source resolution for the approved macro, 30 fps alternate media/sheets with exactly the same timeline, codec-tested MP4/WebM where needed. Use responsive encodes/crops only after source fidelity approval; no enlargement of 512px macro. Export exact last source plate and all registration metadata; web controls remain real DOM. Track measured resource weights, decoding costs, device cadence, first-frame quality and memory; no promise of 48 fps device playback without measurement.

## 5. Ordered checkpoints and approval gates

| ID | Work and deliverable | Gate |
|---|---|---|
| S00 | Lock original assets, rollback, requirements; extract existing pour frames and verify asset hashes. Compare actual current upright/half/full frames; build a defect register. | Existing version retained and new direction documented. |
| S01A | Real production-asset proof: use original can profile/artwork; construct actual pull tab, rivet and scored panel; render matched closed/part-open/open states from one scene with local transforms and aperture validation. | Tab and seal readable; correct brand and dimensions; no visible opening mismatch. |
| S01B | High-fidelity stills of actual empty iced highball, first contact, half-fill, full glass; matched legacy and proposed rendering. Optional simple isolated material map only if warranted; preserve original assets. | Owner approves the actual scene's ice, glass, liquid, reflections, color and lighting at 100% crop, desktop and mobile. Technical metrics alone do not pass. |
| S02 | Block one continuous camera path, using same scene and geometry. Export camera, can, tab, aperture, glass, stream centerline and contact points; produce 6–8 real blocking frames and a short in-page proxy. | Owner approves camera follow-down, can opening and continuous framing. |
| S03 | Re-register emitter and validate physics on approved blocking. Re-simulate as required, reconstruct jet/impact/pool, check volume, ice collision, clearance, waterline, no pre-open flow. | Actual recorded simulation/cache + representative 0.5–1.0s close-up; visible believable flow, not just conservation. |
| S04 | Full-quality single-shot serve; render both responsive gates, compare temporal stability and motion blur, exact opening/final plates; integrate on isolated preview. | User approves full serving shot at actual website scale; no quality regression. |
| S05 | Re-register next-scroll coastal transition to new final plate and camera. Reuse R05B only when actual source geometry, color, first frame and motion match; regenerate otherwise. | Coastline starts only on a new gesture after stable glass; exact responsive handoff and user visual review. |
| S06 | End-to-end regression and delivery: live/recorded modes, codec parity, mobile/desktop, language, touch/wheel/keyboard, replay/back, cancellation/rotation, reduced motion, actual pixel comparison, resource/cadence audit. | All automated tests + actual device review; no silent fallback substituted in a test. |
| S07 | Publish unlisted draft only, verify deployed build marker and assets, record exact commit and rollback; explicit owner approval required before separate gallery promotion. | Verified deployed draft and signed-off experience. |

**Do not advance S01B/S02 merely because a CI render finishes.** A still must be visually inspected against the original can/glass and confirmed by the owner before full motion. A failing visual proof is revised or discarded, not treated as an approved checkpoint. No repeated theoretical passes that hide an unapproved material behind new camera work.

## 6. First implementation and review packet

Begin S01A with a native original-asset and optical surface study alongside a small lid geometry study using the actual can dimensions and texture; do not render an invented product. The legacy R02 `r02-full-scene.py` includes an original profile meridian and photo mapping that may be extracted/reused (not its old open-lid-only approximation). Export the closed and open aperture states, render three matching poses from one actual model, and compare with the old still. Preserve the exact upright plate as the authoritative boundary until matched. Do not imply that a close-up lid render validates the full can, glass, or motion.

Every checkpoint records source commit, input hashes, renderer version and flags, camera/physics manifest, raw preview frames, actual review route or artifact, automated results, known flaws, visual decision and next step. A generated texture must be individually named with source and purpose. Keep older R06 route and public gallery intact. One bounded checkpoint per review; do not commit during a media workflow's push step.

| Checkpoint | State |
|---|---|
| S00 direction / baseline lock | Locked; capture/hash audit pending |
| S01A original asset/lid proof | Blender diagnostic failed; native asset-led proof is the immediate next gate |
| S01B material proof | Not started |
| S02–S07 | Blocked on visual gates |

