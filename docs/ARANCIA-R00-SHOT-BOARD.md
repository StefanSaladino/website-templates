# R00 — Baseline and camera blocking brief

Baseline is immutable: `12e891bef6873c5011ca81282ea0c7db5dbd117a`. The current public-facing gallery is not a target. The approved reference remains A04.1; the D3 draft is the comparison subject. This is a working production brief, not a rendered or visually approved redesign.

## Source-derived baseline

- Existing C++ renderer: 960-square, 48 fps, 445 frames including dry lift; last source timestamp 444/48 = 9.25 s; encoded duration 445/48 = 9.270833 s. Alternate samples every second frame at 24 fps, 223 samples in 14 WebP sheets. Final still from frame 444.
- Dry timeline: lift begins .31 s, settles .79; glass enters .58–1.36; tilt .73–1.58; dry boundary 1.75 s. `poseDry` reduces the current screen scale from 1 to .70 between .42 and 1.17 s. In `Pour::poseDry`, the dry pose is reused for all subsequent frames; the can starts withdrawal at cache time 5.18 s and completes at 6.55 s (serving times 6.93–8.30 s). The projection remains substantially fixed while liquid flows. Camera and physical pose are not cleanly separated in this implementation.
- Glass centre .28 scene units, radius .145, floor .455; the stage spans approximately 1.36 scene units. The nominal final glass foot is at normalized square coordinates (.705882353,.834558824). Nominal glass body is about .213 of source width and .444 of source height, before rim/ice and actual layout. These are source-derived approximations, not screenshot segmentation.
- D2b: six calibrated collision hulls, 361 cached states at 48 fps, 960 Hz simulation. Retain original state cache, geometry, label, color and motion in the R01 camera-only study.
- D3: responsive plate registration uses the above foot coordinates and actual table rectangle. The live shader and both portrait/landscape films depend on this. Any final framing change requires new metadata, opening registration and matching fallback render before integrating the coast.
- Existing four-stop runtime uses one fresh gesture per destination; the layout-induced scroll guard must survive R01. Current serving timing constants are 444/222; derive future constants from media manifest rather than independently hand-editing values.
- Existing test results prove technical continuity and browser navigation, not commercial-grade visual quality. Current live deployment and real-device playback must be checked independently.

## Baseline capture protocol

Run from repo root on the R00 branch:
```sh
cd components
npm install --no-audit --no-fund --package-lock=false
npx playwright install --with-deps chromium webkit
cd ..
node previews/arancia/pour/source/capture-r00-baseline.mjs /tmp/arancia-r00
BROWSER=webkit node previews/arancia/pour/source/capture-r00-baseline.mjs /tmp/arancia-r00
```

Capture at 1366×768, 390×844, 844×390, 320×568. Save exact displayed frames, observed phase/media clock, actual canvas/film state, responsive bounds, resource timings and browser recordings. Software-rendered CI is useful for relative comparison, not device fps. Real phone recording supplied December 15 remains the mobile visual reference; request desktop/manual verification during review. In-page capture uses approximate elapsed samples; FFmpeg extraction uses exact frame indices.

## Camera-blocking proposal for R01

**Coordinate system:** existing renderer scene units; preserve world-space simulation coordinates in this phase. Introduce explicit camera framing transform with centre (cx,cy), scale z and optional modest perspective later. At first implement a camera-space ray/coordinate transform, not a DOM zoom, post-process crop of the previous video, or relocation of simulation bodies. Sample background, can, glass, reflections and parcel projection using the same inverse map. Export projected object bounds, floor, foot and aperture in a per-frame manifest. Do not invent a focal length for the current orthographic-like renderer; z is the relative field-of-view scale. A proper perspective camera may be evaluated once R02 selects a renderer.

Proposed centres and scales below are starting blocking values for review, not approved final coordinates. Smooth C1 transitions with zero initial and terminal camera velocity; preserve first frame exactly. All timings refer to current 48 fps serving timeline, not recording time.

| Beat / source time | Camera intent | Proposed camera centre / relative zoom | Composition and movement |
|---|---|---|---|
| Upright 0.00 | Locked match | (0,0), 1.00 | Existing can silhouette and table shadow exactly preserved; no reframe before the gesture |
| Release .45 | Observe base clearance | (0,0), 1.00 | Let the shadow separate before attention moves |
| Glass entrance 1.10 | Establish both objects | (.00,0), 1.00 | Keep the lid, label, glass foot and rim readable; no clipping introduced |
| Dry tilted 1.75 | Transfer interest to aperture/ice | (.03,-.03), 1.00 | Preserve entire pair and registered world nozzle; frame is continuous across the cache boundary |
| First impact ~1.8–2.2 | Move toward contact | (.045,-.035), 1.04 | Keep jet visible end to end; verify timing against actual cache |
| Half fill ~4.2–4.8 | Controlled push toward highball | (.075,-.025), 1.10 | Can, stream and glass remain connected; no camera drift that clips the lid |
| Cutoff ~6.8–6.95 | Let the last drop clear | (.10,0), 1.14 | Emphasise the surface, not an arbitrary zoom |
| Withdrawal ~7.0–8.30 | Follow the attention, not can | smooth approach to (.28,.12), 1.55 | Can exits naturally; glass becomes hero, full foot and ice retained |
| Filled rest 9.25 | Stable editorial portrait | (.28,.12), 1.55 | Glass centred within stage, camera stops; nominal glass height ~.69 of source square, not a tiny right-aligned prop |

These values should be evaluated with actual rendered bounds: if any intended visible silhouette is cut off, constrain the camera before increasing magnification. The glass entrance may intentionally begin outside the frame; the eventual resting object must not be cropped. At final camera position the projected glass foot is approximately (.5,.882) in the square (source-space calculation using floor .455 and span 1.36); final gate must be exported from actual renderer, not copied into shader by hand. The initial focus and light remain unchanged; move lights only in R02 after match approval.

### Responsive stage

- Desktop: keep the approved type layout and position the product within its existing stage. New glass is central to that stage, not necessarily to the viewport. Prioritize label and stream throughout.
- Portrait: use the square plate width permitted by safe-area and copy; the hero glass is centred in that stage. Preserve a generous rim/foot margin. If the viewport allows, increase visual prominence through actual rendered camera projection rather than enlarging a raster beyond its resolution.
- Short landscape and small mobile: keep copy, primary button, secondary controls and stage visible without overlap. Evaluate explicit camera limits and if necessary a distinct composition with the same world motion. Do not hide controls to make the shot look larger.
- All: compare occupied pixels, bounding boxes, contact point and text safe area against the baseline; use visual review over arbitrary percentage scores. Reduced-motion endpoint must match the normal final plate.

## Material comparison brief for R02

Same approved camera and geometry for three representative stills: dry iced glass at frame 84, flowing/partially filled around frame 216, and final glass at frame 444 (exact future timestamps derive from new timeline). Keep original label texture `templates/arancia/rossa.webp` and photo-calibrated glass dimensions. Existing six convex hulls are collision proxies, not a demand for angular render geometry. The supplied real highball cutout is the reference from earlier work; its original asset must be recovered/verified before a new mesh is approved. Compare C++ optical improvements to offline physically based render if justified. Do not substitute new unapproved imagery. Evaluate translucent edges, heavy base, clear ice inclusions, neutral highlights, coherent contact shadow, liquid absorption, surface and flicker. Decide renderer only after paired still review. No full-quality batch before approval.

## R00 status

- Source-derived baseline and proposed blocking: documented.
- Capture and manifest tooling: implemented; CI outputs and manual desktop/phone checks pending.
- Real highball reference recovery and actual renderer comparison: not yet completed.
- R01 camera values: proposed, not visually approved.
- Gallery and currently deployed preview remain unchanged.
