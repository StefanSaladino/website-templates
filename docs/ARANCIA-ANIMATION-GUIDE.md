# ARANCIA animation guide

> **Current assignment:** follow the [locked stream-follow rebuild roadmap](ARANCIA-STREAM-FOLLOW-ROADMAP.md). This guide is retained for setup, reference assets, prior implementation and validated engineering patterns. Its old dry-lift-first assignment and serving blocking are superseded by S01A/S01B visual asset proof and the approved stream-follow sequence.

**Start here before changing the serving ritual or adding a chapter.** This guide describes the next implementation. The [template README](../templates/arancia/README.md) describes what ships today. The [fluid experiments](../templates/arancia/source/A05.2-ROADMAP.md) record earlier work, including approaches we set aside.

The visitor should be able to follow one physical object through every change of scene. In the opening, the orange splits and juice reveals the can. A drop leaves that can, takes the camera with it, hits the table and draws itself back into the same can. **The next scroll should lift that exact can off that exact table.** Watch the shadow leave the base. That small moment tells the viewer that the can moved.

**Your first assignment is the dry lift.** In the unlisted preview, make the reformed can wait for a fresh gesture. Then reproduce the lift and glass entrance with the original lighting. Review that movement in the page before adding the new fluid.

| I need to… | Start here |
| --- | --- |
| Understand the experience | [Reference versions](#watch-these-three-versions-first) and [scroll behaviour](#what-the-visitor-controls) |
| Get a local copy running | [Setup](#set-up-a-working-copy) and [source map](#find-the-right-source) |
| Implement the first checkpoint | [Six reference frames](#reproduce-the-original-handoff) and [dry lift](#build-the-lift-before-adding-liquid) |
| Work on liquid, ice or delivery | [Offline rendering and simulation](#offline-rendering-and-simulation) |
| Test or share a build | [Browser review and release](#browser-review-and-release) |
| Plan another chapter | [Brief for the next animation](#planning-the-next-animation) |

## Watch these three versions first

Open each from the beginning in a fresh browser tab. Use the same viewport and English for the comparison. Repeat in Italian and on a phone before judging the composition.

| Version | What to study |
| --- | --- |
| [A04.1 · original experience](https://stefansaladino.github.io/website-templates/previews/arancia/) | The label inside the falling bead, the camera tracking the impact, the warm studio, and the pause on the upright can. This is the reference for movement and scroll behaviour. |
| [A05.1 · gallery](https://stefansaladino.github.io/website-templates/templates/arancia/) | The can lifts from its resting pose and tips as the glass arrives. Use this opening and the camera move toward the glass as visual references. This version automatically chains the pour to the rise. Its fluid and ice still need work. |
| [A05.3.4u · unlisted pour study](https://stefansaladino.github.io/website-templates/previews/arancia/pour/) | Study impact, ice movement, flow taper and the last drop. The staging and automatic start failed review. Keep this version out of the gallery. |

At [the review revision](https://github.com/StefanSaladino/website-templates/tree/4f9559605786e769c4d5cb3d240f76b142fe893e/previews/arancia/pour), the controller calls `finish(true)` as the pool ends. It switches to `first.webp`, applies `.studio` and starts the player. At 6.30 seconds in the 15 December 2026 phone recording the can is upright. At 6.33 it is already tilted about 49°, much smaller and higher, the glass is present, and the background has changed from `#610e13` to `#260304`. That time belongs to the recording. Never use it as a playback delay.

Two things need to change independently. The visitor chooses when to lift the can. The renderer supplies all the motion from the upright position. A new trigger alone would still expose the cut. A crossfade would briefly show two cans.

## What the visitor controls

**A fresh scroll gesture starts one transition.** Native scrolling selects the next resting point. Once started, the movement runs on its own clock, so gravity and the flow of juice keep their timing even when a finger leaves the screen. Keep wheel distance and scroll velocity out of the simulation. Do not seek an MP4 on every scroll event.

The following four resting points are the proposed layout for the next preview. The existing gallery has three. The separate hold on the filled glass lets the visitor look at the drink before leaving for the coast.

| Resting point | What stays visible if the visitor does nothing | Next downward gesture or equivalent button |
| --- | --- | --- |
| Chilled can | The opening resolves on the illustrated can against cream. Small beads form, detach once and fall out of view. | Follow one bead into the splash. Track it into the pool as the can reforms. |
| Upright can | The can rests on the lit burgundy table. The serving copy is readable. Waiting here never starts a pour. | Lift the can, reveal the iced highball, tip the can, pour, withdraw and move closer to the filled glass. |
| Filled glass | The full glass holds its position. The ice settles. Fine bubbles can continue to rise. | Dissolve the rim and ice into a wave, follow the water and surface at Cefalù. |
| Coast | The real photograph fills the screen. The sea moves gently. The closing copy fades in only after the shoreline settles. | Offer replay, return to the glass, or start again. |

The existing orange opening can still play on entry. Preserve play, pause, skip and label inspection. Use the same destinations for touch, wheel, keyboard and buttons. A deliberate upward gesture should return to the preceding stable composition. Cancel obsolete playback and pending actions when going back. Avoid running gravity or a liquid simulation backward.

## Set up a working copy

Use Bash on Linux or Ubuntu under WSL 2 on Windows for these commands. Keep the checkout in the Linux filesystem when rendering many frames. Use a local working branch. The GitHub Pages site serves the repository paths on `main`.

```bash
git clone https://github.com/StefanSaladino/website-templates.git
cd website-templates
git switch -c arancia/continuous-serving-ritual
python3 templates/oltre-dolomiti/audit/range-server.py
```

If you already have a checkout, skip cloning. Inspect `git status` and branch from an up-to-date main in a clean working tree. The server intentionally lives under another template. Run it from the repository root so both the preview and its shared files resolve. Open [the local preview](http://127.0.0.1:8080/previews/arancia/pour/) and [the local gallery version](http://127.0.0.1:8080/templates/arancia/). No build or Blender install is needed to view them. In another terminal, confirm that media byte ranges work.

```bash
curl -fsS --range 0-15 -D - -o /dev/null http://127.0.0.1:8080/templates/arancia/pool.mp4
```

Expect HTTP 206 and a `Content-Range` beginning with `bytes 0-15/`. A `file://` tab cannot reproduce this delivery path. Stop the server with Ctrl+C before running the automated gallery check, which owns port 8080.

### Software stack

| Work | Tools | Where they run |
| --- | --- | --- |
| Layout, text, interaction | HTML, CSS, plain JavaScript, DOM, native scroll, `requestAnimationFrame`, Canvas 2D | Browser. Keep type and controls live in the page. |
| Product animation | C++17, GCC with OpenMP, ImageMagick `convert`, FFmpeg with libx264 and libwebp, FFprobe | Offline. C++ generates the product frames. FFmpeg encodes the inline layers and alternate WebP sheets. |
| Coast | WebGL 2 and GLSL, with pre-rendered portrait and landscape alternatives | Browser. Node.js and Playwright can run the same shader offline. |
| Browser tests | Node.js 22, npm, Playwright 1.56.1, Chromium, WebKit, Python 3 | Development and CI. Vite builds the component showroom. ARANCIA itself is a static site. |
| Fluid and material studies | Python 3.12, NumPy, SciPy, MuJoCo, scikit-image, Blender 4.2.22 with Cycles | Offline only. Keep the simulation and Blender dependencies off the visitor’s device. |

For the native tools on Ubuntu, install `build-essential imagemagick ffmpeg python3 python3-venv curl git` through your package manager. Check `g++ --version`, `convert -version` and `ffmpeg -encoders | grep -E 'libx264|libwebp'`. Use the ImageMagick 6 `convert` executable expected by the scripts. Install Node 22 before setting up the browser checks. From the repository root, run the following in a subshell.

```bash
(
  cd components
  npm install --no-audit --no-fund --package-lock=false
  npx playwright install --with-deps chromium webkit
)
```

## Find the right source

| File | Responsibility |
| --- | --- |
| [Original controller](../previews/arancia/condensation.js) | Read `finish()` and `scroll()` to see how the approved animation rests on the can and waits. Preserve this reference. |
| [Preview page](../previews/arancia/pour/index.html) and [styles](../previews/arancia/pour/preview.css) | Work here for the next preview. The page borrows [hero.css](../templates/arancia/hero.css), artwork, fonts, the opening, pool and coast photograph from the gallery. Keep relative paths valid. |
| [Preview controller](../previews/arancia/pour/condensation.js) | Tracks the bead, measures the stage, handles scroll destinations, selects the active player, controls focus and starts the sea. |
| [Opening renderer](../templates/arancia/source/scene.cpp) | `Scene::pose` times the movement. `orange`, `juice`, `fans`, `spray` and `package` build the reveal. `package` maps [rossa.webp](../templates/arancia/rossa.webp) onto the can profile. |
| [Pool renderer](../templates/arancia/source/pool.cpp) | `prepare` places the same can and lights the table. `pool`, `column`, `particles` and `water` create the impact, rise and refraction. |
| [Gallery serving renderer](../templates/arancia/source/serve.cpp) | `Serve::set` controls lift, tip, glass entry and exit timing. `plate` lights the set, `metal` draws the can, `jet` and `ribbon` draw the stream, and `glass`, `ice` and `drink` handle the interior. |
| [Preview sea](../previews/arancia/pour/sea.js) and [fallback builder](../templates/arancia/source/sea.cjs) | `makeSea` receives the glass position and samples the glass and coast. The builder reads assets from its working directory. |
| [Gallery test](../components/scripts/test-arancia-registration.mjs) | Tests registration, current playback, language, fallback and navigation. Its route and expected sequence are specific to the gallery. |

Keep the next preview’s new rendering source alongside it, or in an isolated working copy until integrated. Editing the shared gallery CSS or replacing its media changes the reference too. Check every changed path before publishing.

## Reproduce the original handoff

Open a fresh Bash terminal in `templates/arancia`. This exercise uses the original source to render six stills in a temporary directory. It leaves the gallery media untouched. Use the temporary directory printed by the script to open the files side by side.

```bash
set -euo pipefail
out=$(mktemp -d)
printf 'Reference frames in %s\n' "$out"
export OMP_NUM_THREADS=2
convert rossa.webp -depth 8 "rgba:$out/rossa.rgba"
for src in pool serve; do
  g++ -std=c++17 -fopenmp -O3 -ffast-math -march=native \
    "source/$src.cpp" -o "$out/$src"
done

render_still() {
  "$out/$1" 960 1 "$2" "$3" "$out" |
    ffmpeg -v error -f rawvideo -pixel_format rgb24 -video_size 960x960 \
      -i pipe:0 -frames:v 1 -update 1 "$out/$4.png"
}
render_still pool 60 4.233333 00-pool-end
render_still serve 48 0 01-serve-start
render_still serve 48 0.666667 02-lift
render_still serve 48 1 03-glass-entry
render_still serve 48 1.666667 04-first-flow
render_still serve 48 8.479167 05-filled
```

The renderer arguments are square width, frame count, samples per second, start time in seconds and texture directory. It writes raw RGB pixels to standard output. The pipe tells FFmpeg how to interpret them. For an animation with `N` frames, frame zero starts at zero and the last frame is at `(N − 1) / fps`. Using the duration instead can move a highlight or drop one frame too far.

1. Alternate between `00` and `01` at actual size. The label, top rim, base and halo should stay put. Check the contact shadow separately. Small shading differences are easier to see by blinking between frames.
2. In `02`, the base should visibly leave the table before the large rotation. In `03` the glass arrives from the right. In `04` the stream should start at the opening. In `05` the camera has moved toward the glass.
3. Compare those images with [the study’s opening frame](../previews/arancia/pour/first.webp). Identify which pieces of motion are missing before touching the liquid.

## Build the lift before adding liquid

Work in [the preview directory](../previews/arancia/pour/). Make one small checkpoint at a time. The first review should start on the orange and end with an empty iced glass under the tilted can.

**Use the gallery’s first 68 frames for a local timing test.** In a working copy of the preview, temporarily use `../../../templates/arancia/serve.mp4` for the serving layer and `../../../templates/arancia/frames/serve-` for its alternate sheets. Stop the test at source frame 67, about 1.396 s, before emission. This is a shortcut for testing the controller with the existing gallery glass. The final dry lift must feature the intended highball.

- In `preload()` check the video URL. In `getSheet()` check the sheet prefix. The gallery and study files share names. Confirm the full request path in DevTools.
- In `readShot()` use the serving player’s clock and pause on the dry pose. For the 24 fps alternate player use sample 33, corresponding to source frame 66. Hold the last painted view during this test. Calling the present `finish()` would replace it with the full glass.
- Remove the temporary stop and test paths before integrating the new assets. Do not append the study at this point. The can opening, camera, glass and lighting must remain aligned from the lift through the flow.

### 1. Put the visitor back in control

The browser uses `at` for the selected scroll destination and `phase` for the movement currently running. Keep those separate. This sketch describes the intended behaviour. It is not executable code.

```text
on pool complete       show upright can and enter upright rest
on next gesture        begin lift from upright rest if the player is ready
on pour complete       show the matching filled glass and enter glass rest
on next gesture        begin the sea transition from glass rest
on shoreline settled   reveal the closing copy and enable coast controls
```

- In `index.html` give the filled glass its own native stop. Update `offset()`, `visit()`, `jump()`, `scroll()`, restoration and every hard-coded destination together. Use one list of stops and divide the available scroll distance by the number of intervals. Check both `at` and `phase` when handling input.
- Replace the pool’s automatic `finish(true)` path. Keep `.table[data-view=still]` on `ice.webp` and `#coldDew` at rest. Preload the lift while the can reforms. Loading or finishing a player must never count as a gesture.
- Consume one deliberate gesture once. Carry the existing touch release and wheel momentum guards across each transition. Discard stale queued events on replay, back and restart. For the first preview, let an in-progress movement settle before accepting the next forward step.
- Make the primary control name the next action. Suggested pairs are **Pour over ice** / **Versa sul ghiaccio** and **Take me to the coast** / **Portami al mare**. Update both languages, the region description and focus destinations. Re-render the copy without resetting motion when the language changes.
- Route button and keyboard activation through the same state changes as scrolling. Keep hidden regions `inert` and `aria-hidden`, restore focus to a visible control and respect `prefers-reduced-motion`. For reduced motion, step between the corresponding stills.

**Pass condition.** Leave the reformed can untouched for ten seconds. It stays upright. One subsequent swipe starts exactly one lift. A long trackpad gesture cannot send the visitor straight to the sea.

### 2. Match the last frame before moving anything

A *plate* is the rendered image behind or around an object. The *handoff* is the instant the next layer takes over. Both sides must describe the same physical scene.

| Property | Starting reference | How to check |
| --- | --- | --- |
| Can | `rossa.webp`, the original cylindrical profile, upright roll, original condensation and label crop | Overlay the final pool frame and first serving frame at 50% opacity in a review tool. Double edges show a mismatch. Remove the overlay for playback. |
| Ground | The square spans 1.36 scene units. Floor Y is 0.455 with positive Y down. Its normalized position is `0.5 + 0.455 / 1.36 ≈ 0.83456`. | `measure()` puts the contact point at half the table width and 83.456% down the square. Use the measured table rectangle, including on phones. |
| Light | `#610e13` at the outer edges, orange-red halo, warm rim light, contact shadow and soft floor reflection | Check the whole page, CSS background, theme colour and edge masks. Eliminate the study’s dark `.studio` switch and mismatched poster. |
| Camera | The can starts centred at the same scale. The label stays legible through lift. | Compare the rim, label centre and base before and after the handoff, including while the next asset decodes. |

Use the gallery’s `Serve::set` and `plate` as the starting point. For the first motion test, carry the original can and floor through lift and entry. Ease the shadow away as the base rises. Move the can left while the glass enters from the right. Give the rim clearance before tipping. The can should turn around its opening once it reaches pouring position. Keep the same apparent can-to-glass proportions through the move. Let camera motion explain scale changes.

The existing gallery timing gives an initial blocking pass, meaning a rough pass that establishes positions and timing. Lift starts near 0.31 s, glass entry near 0.58 s, tip near 0.63 s and flow near 1.44 s. These times start **after** the new gesture. Adjust them together based on the in-page result.

**Pass condition.** The last pool frame, waiting still, first lift frame and first visible motion all look like the same can on the same set. Watch the join at normal speed and frame by frame. Check that only one condensation bead leaves the label. Keep a single owner for each moving object when switching layers.

### 3. Add the pour and physically connect it to the glass

Use the first exercise to lock the composition. Then bring in the useful dynamics from the study. A developer can work on the controller and dry lift without running a solver.

- **Opening.** Use the transformed can opening as the stream’s origin at every frame. Project that point through the same camera as the glass. Match it to the simulated inlet before rendering. Check the first, middle and last flowing frames for a visible gap or a jet coming through metal.
- **Flight.** Let the flow build, accelerate under gravity and narrow. The first liquid must travel through the air before anything inside the glass reacts. The study uses about five seconds of flow. Preserve variation and a taper at cutoff.
- **Impact.** The stream crosses the back rim, passes behind the front rim and hits the upper ice. Show local splash, runoff and a disturbance that travels outward. The liquid pools at the bottom. Ice displaces volume, rotates independently and lifts as it becomes buoyant. Avoid a straight rising colour mask.
- **Optics.** Keep the tall highball, transparent walls, thick foot, condensation, clear ice edges and warm transmitted light. Submerged ice picks up the drink’s colour. Keep enough contrast to see the waterline and avoid an opaque orange column. Use the supplied glass reference for shape and materials. Retain the existing artwork and real coastline.
- **Finish.** Return the can toward upright as the flow breaks. Follow the final droplet until impact. Withdraw the can, move toward the glass, let waves decay and preserve small rising bubbles. Hold the final frame without changing the lighting.

The recommended integration path keeps the original product composition and uses the simulation for the liquid and moving ice. If using separate render passes, export colour, transparency, depth, shadows and reflections from the same camera. Check the order of the rear wall, jet, ice, liquid and front wall. Refraction depends on what lies behind the glass, so render against the intended burgundy lighting. For a unified 3D render, first match the upright reference and its lens framing in that renderer. Either path must pass the dry lift test.

### 4. Turn the glass into the sea

Generate `glass.webp` from the exact final pose. Measure the rim, foot, width and centre in the new image. Pass the same rectangle from `measure()` into `makeSea().begin`. In `sea.js` check `label`, `melt`, the glass radius, the occlusion bounds and the shader's starting colour. The old glass dimensions are useful only for the old glass.

Start the refraction at the existing rim and carry it through the ice and sides. Let the glass lose its shape as the moving water takes over the frame. Match the water’s hue, horizon, reflected sunset and wave size to [the real Cefalù photograph](../templates/arancia/cefalu.jpg). Keep the shore and buildings stable. Reveal the text after the camera has surfaced. Preserve the photographer, original link, CC BY 2.0 licence and adaptation notice in the credit dialog.

Check the last pour frame, held glass and first sea frame side by side. The base must stay put. Rebuild both coastal fallback films from the same new glass and shader. Otherwise a phone using fallback can show the old glass for a frame.

## Offline rendering and simulation

### Rebuild the original product layers safely

These repository scripts write output directly into the current directory. Use a disposable copy so a test cannot replace the gallery. From a fresh Bash shell at the repository root, run only the builds you need. The full set is CPU intensive.

```bash
set -euo pipefail
root=$PWD
work=$(mktemp -d)
cp -R templates/arancia "$work/reference"
printf 'Working copy in %s\n' "$work/reference"
(
  cd "$work/reference"
  export OMP_NUM_THREADS=4
  bash source/build.sh
  bash source/pool.sh
  bash source/serve.sh
  NODE_PATH="$root/components/node_modules" node source/sea.cjs
)
```

| Builder | Outputs | Gallery reference |
| --- | --- | --- |
| [build.sh](../templates/arancia/source/build.sh) and [frames.sh](../templates/arancia/source/frames.sh) | `transform.mp4`, `still-0.webp`, `still-374.webp`, numbered sheets | 960 × 960, 60 fps, 375 frames, 6.25 s |
| [pool.sh](../templates/arancia/source/pool.sh) | `pool.mp4`, `surface.webp`, `ice.webp`, `frames/pool-*.webp` | 960 × 960, 60 fps, 255 frames, 4.25 s |
| [serve.sh](../templates/arancia/source/serve.sh) | `serve.mp4`, `glass.webp`, `frames/serve-*.webp` | 960 × 960, 48 fps, 408 frames, 8.5 s |
| [sea.cjs](../templates/arancia/source/sea.cjs) | `swell-tall.mp4` and `swell-wide.mp4` | 576 × 1152 and 1152 × 720, 48 fps, 258 frames each |

The scripts reproduce the existing gallery. The new integrated shot still needs to be built. To render a **preview** coast, stage the preview’s `sea.js` and matching `glass.webp` with the original `cefalu.jpg` in the disposable directory before running `sea.cjs`. The fallback process requires working WebGL 2 in Chromium. Run it with `CHROMIUM` set to a compatible executable if Playwright’s default browser is unavailable.

### Reproduce the ice and liquid study separately

Use this section when working on the physics. [pour-dynamics.py](../templates/arancia/source/pour-dynamics.py) integrates five rigid pieces of ice at 600 steps per second. It tracks liquid in flight, adds delivered volume to a wave surface and estimates displacement, buoyancy, drag and impact. [pour-buoyancy.py](../templates/arancia/source/pour-buoyancy.py) uses the meshes, transforms and camera to render them. [pour-lab.py](../templates/arancia/source/pour-lab.py) supplies shared Blender functions. The wave model approximates splashes and drainage. Review the rendered motion even when every numerical check passes.

From the repository root, use Python 3.12 with venv support. Install the Blender 4.2.22 LTS binary separately and make `blender` available on PATH. Keep the following commands in the same Bash session. Use the virtual environment’s Python for dynamics and Blender’s own Python for scripts importing `bpy`.

```bash
set -euo pipefail
lab=$(mktemp -d)
printf 'Simulation directory %s\n' "$lab"
python3.12 -m venv "$lab/venv"
py="$lab/venv/bin/python"
"$py" -m pip install numpy==2.3.5 scipy==1.17.0 mujoco==4.1.0 scikit-image==0.26.0
export OPENBLAS_NUM_THREADS=1
src=templates/arancia/source
"$py" "$src/pour-dynamics.py" "$lab/cache" --seed 12
"$py" "$src/pour-dynamics.py" "$lab/cache" --mesh all
"$py" "$src/pour-dynamics.py" "$lab/cache" --verify
```

Open `cache/physics-check.json`. The seed-12 reference has 169 simulation states, first impact at frame 4, approximately 277.86 mL delivered and 270.76 mL reconstructed. The difference is a mesh approximation. Investigate missing frames, escaping fluid, detached jets, synchronized ice motion or duplicated cutoff drops before shading. The verifier rejects a final reconstructed volume error above 5%.

Build the studio from source so the procedure also works after CI artifacts expire. [studio.py](../templates/arancia/source/cycles/studio.py) reads the ice outlines in [calibrate-glass.py](../templates/arancia/source/calibrate-glass.py). [can-benchmark.py](../templates/arancia/source/can-benchmark.py) adds the [can rig](../templates/arancia/source/cycles/can.py) and packs the existing label. Eight samples keep this diagnostic pass inexpensive.

```bash
src=templates/arancia/source
blender -b -t 4 --python-exit-code 1 -P "$src/cycles/studio.py" -- \
  --out "$lab/studio" --size 640 --samples 8 --denoise
blender -b "$lab/studio/studio.blend" -t 4 --python-exit-code 1 \
  -P "$src/can-benchmark.py" -- --out "$lab/can" --samples 8
blender -b "$lab/can/can-studio.blend" -t 4 --python-exit-code 1 \
  -P "$src/pour-buoyancy.py" -- --out "$lab/cache" --take camera \
  --frames all --size 480 --samples 8 --camera-only
blender -b "$lab/can/can-studio.blend" -t 4 --python-exit-code 1 \
  -P "$src/pour-buoyancy.py" -- --out "$lab/cache" --take checks \
  --frames=-23,4,60,120,123,168 --size 480 --samples 8
```

Inspect `cache/camera/camera.json` for glass bounds, rim clearance and nozzle error. The six files in `cache/checks/` cover the study’s initial pose, impact, mid-pour, cutoff, last drop and settled glass. Frame numbers run from −23 through 168. The PNG number is the simulation frame plus 24. Negative frames use the dry state. For a camera-only iteration, the mesh step can wait until the poses pass.

**Units matter.** MuJoCo uses metres. Liquid coordinates are millimetres. One Blender unit here is 100 mm. Multiply the liquid position by 0.01 to place it in Blender. The C++ screen uses positive Y down. Project 3D points through the camera before comparing them with the CSS rectangle.

**The study’s 480 × 480, 24 fps output is for diagnostics.** Aim for at least the gallery’s native 960 × 960 and 48 unique frames per second for the serving layer. Preserve the opening and pool at 60 fps. Check label detail and cadence on the actual device. Upscaling and repeating frames cannot restore missing detail.

When increasing the sampling rate, express the shot in seconds. Audit `fps`, `steps`, `stop`, `end`, frame-indexed camera curves, the pre-roll, foam, output numbering and verification windows together. At 24 fps, 600 Hz gives 25 physics steps per frame. At 48 fps, 600 Hz gives 12.5. Rounding that every frame drifts over time. Either sample the simulation at exact output timestamps or choose a compatible integration rate and revalidate the physics. Render genuine intermediate motion before encoding.

### Deliver the animation inside the page

Keep one visible version of each moving object at a time. Keep the browser in charge of the chapter, camera alignment, accessible text and controls. Pre-rendering expensive frames is part of the original technique. A complete standalone studio clip with its own staging breaks the composition.

1. Keep a matching still visible until the incoming layer has a decoded frame. Use `muted` and `playsinline` for video. Handle rejected playback, stalls and tab visibility changes. Retain the existing `token` guard against old callbacks. Never fade to black to hide loading.
2. For video, follow the native encoding example in `serve.sh`, including BT.709, H.264, `yuv420p` and `+faststart`. Avoid baking the header, copy, buttons, page crop or language into the frames.
3. Build alternate WebP sheets at the same time. The current player uses 4 × 4 tiles of 512 pixels. A sheet contains 16 samples. For 408 source frames sampled every other frame, 204 samples need 13 sheets numbered 0 through 12. The study has 12. Update `fps()`, the duration in `readShot()`, `fallback()`, last-sheet calculations and file references together. Limit decoded sheets to the current one and a short look-ahead.
4. Match every waiting still to its adjacent animation. Version the page’s references to changed scripts, sheets, stills and movies together. Test both a cold load and a reload with cached assets.

Check the actual files with FFprobe. Run this from the repository root to compare the existing delivery formats.

```bash
for media in templates/arancia/{transform,pool,serve}.mp4 previews/arancia/pour/serve.mp4; do
  printf '%s\n' "$media"
  ffprobe -v error -select_streams v:0 \
    -show_entries stream=width,height,avg_frame_rate,nb_frames,duration \
    -of default=nw=1 "$media"
done
```

## Browser review and release

### Test the interaction first

Start at the full preview URL without query parameters. Exercise the actual scroll path before using buttons or a scene shortcut. In DevTools, inspect `document.querySelector('.table').dataset.view`, the active player’s `currentTime`, the computed background of `.cellar` and the page’s theme colour. At upright rest the serving clock should remain at zero.

The [registration test](../components/scripts/test-arancia-registration.mjs) currently hard-codes `/templates/arancia/`. Its `ritual()` case waits for automatic pouring immediately after `#follow` and then expects `#travel[data-queued]`. Those assertions correctly describe the older gallery. They cannot certify the next preview.

Create a preview-specific test using the existing browser setup, range server and error collection. Keep the gallery check intact until promotion. Suggested first regression case, inside a Playwright test with the preview open and the hero settled, using the current selectors and the proposed resting states:

```js
await page.mouse.wheel(0, 250)
await page.waitForSelector('.table[data-view="still"]')
await page.waitForTimeout(10_000)
assert.equal(await page.getAttribute('.table', 'data-view'), 'still')
assert.equal(await page.locator('#serveFilm').evaluate(v => v.currentTime), 0)

await page.mouse.wheel(0, 250)
await page.waitForSelector('.table[data-view="pouring"], .table[data-view="frames"]')
await page.waitForSelector('.table[data-view="glass"]')
assert.equal(await page.locator('#coast').isVisible(), false)
await page.mouse.wheel(0, 250)
await page.waitForSelector('#coast[aria-hidden="false"]')
```

Use Node’s `assert/strict` and a desktop Playwright page for this example. The deliberate ten-second wait tests an unwanted timer. Use state assertions for the rest. Add touch, upward navigation, rapid consecutive input, keyboard and reduced-motion cases. On promotion, update the gallery test’s assumptions about the queue, destination count, replay and reduced-motion stills.

Run the existing gallery checks in a clean checkout with port 8080 free.

```bash
(
  cd components
  npm run build
  npm run check:arancia
  BROWSER=webkit npm run check:arancia
)
```

### Inspect the whole sequence

| Check | How to test | Pass condition |
| --- | --- | --- |
| Phone and desktop | 320 × 568, 390 × 844, 768 × 1024, 1366 × 768 and 1440 × 900. Include a physical iPhone in Safari and the in-app browser used for review when available. | No clipped rim, can, type or controls. The ice and impact remain legible. Rotation and toolbar changes preserve the point of contact. |
| Continuity | Record the full route. Step through the final moving frame, waiting still, first decoded frame and first motion at each join. Replay at normal speed. | No duplicate bead, mismatched label, sudden change of scale, visible square, dark flash, dropped object or premature text. |
| Alternative players | Test default playback, `?frames=1&sea=film` and `?sea=live`. Check which player actually ran. Block media requests and test with WebGL unavailable. | The same compositions and destinations survive. On failure, a usable still and working controls remain. |
| Input and accessibility | English by default, Italian switch mid-scene, tab order, Enter, Space, Escape, replay, back, reduced motion and the credit dialog. | One action per gesture. Visible focus. No background controls taking focus or forced animation under reduced motion. |
| Performance | Inspect the Network and Performance panels on cold and warm loads. Hide the tab, return, then replay three times. | No competing clocks, audible playback, repeated downloads per scroll event, growing sheet cache, long blank interval or jump after resume. |

For motion judgements, watch the installed preview at full screen size. A player can decode correctly and still look like a separate insert. A 30 fps phone recording can reveal a hard cut. Use the source files and browser playback metrics to assess 48 or 60 fps delivery.

### Troubleshooting

| Symptom | First place to look |
| --- | --- |
| Scene advances when the user stops | Inspect the end of `tickCamera`, `finish(true)`, queued inputs and momentum from the previous gesture. |
| Can moves before the lift begins | Compare `ice.webp`, the poster and frame zero. Inspect `data-view` and `.studio` in the preview CSS. |
| Reverse scroll lands on the wrong chapter | Find each reference to `at===2`, `extent()/2` and the old restoration thresholds. Check anchor alignment after resize. |
| Stream appears pasted onto the glass | Check inlet projection, the front rim’s occlusion and the frame of first ice contact. |
| Only the alternate player jumps | Check tile indexing, final sheet count, stale URLs, and `shotTime` when falling back. |
| Glass jumps as the wave starts | Compare the held still against the shader texture and both rendered coast openings. Verify the floor position and glass bounds. |
| Button works but phone scroll does nothing | Check touch release, `locked`, `park()`, viewport resizing and whether the browser rejected inline playback. |

### Deliver a checkpoint

1. **Dry lift.** Share the full unlisted route from the orange through glass entry. Include the before and after frames at the handoff. Check framing before investing in final fluid renders.
2. **Pour.** Review impact, fill, cutoff, can exit and the held glass in that same route. Keep the coast available for continuity checks.
3. **Crossing.** Review the complete journey into Cefalù on the default and alternate players. Record browser, device, viewport, language, commit, observations and anything still untested.
4. **Gallery.** Keep the review under `previews/arancia/pour/` until the integrated experience has visual approval. An unlisted Pages path is accessible to anyone with the URL. Share the full page as the primary review. A diagnostic movie or `?pour=1` link skips the very transition under review.

Before pushing a preview, inspect `git status --short`, `git diff --cached --stat` and `git diff --cached --check`. Stage only the intended files. Keep caches, raw frames, temporary binaries, local dependency folders and Blender work files outside the published assets. The historical [studio workflow](../.github/workflows/arancia-studio-pour.yml) contains a direct push to main and references an old staging directory. Do not run it for preview generation.

After approval, promote the matching controller, styles, source, media, posters, sheets, coast assets and tests together. Resolve paths for the gallery directory and remove preview-only entry behaviour. Verify the deployed revision from the gallery card on a fresh load. Preserve A04.1 as a comparison point. If a regression appears, restore the last working set together so a new player cannot load an incompatible old sheet.

## Planning the next animation

Before coding another transition, write a short brief in the issue or review notes. Use a still from the preceding chapter as the first reference.

| Question | Example from ARANCIA |
| --- | --- |
| What is the visitor looking at when they stop? | The upright can and its floor reflection. |
| What action begins the next movement? | A new downward gesture or the equivalent serving button. |
| What stays recognisable across the join? | The same printed label, light on the rim and shadow under the base. |
| What physically causes the next change? | The can lifts and tips. Juice hits the ice. The liquid rises and floats the cubes. |
| What belongs to the browser and what is rendered offline? | The browser owns navigation, camera placement and copy. The expensive liquid and ice frames are prepared offline. |
| Where does the camera settle, and what will the next renderer need? | A full glass with measured rim and foot, a matching still and the last frame’s lighting. |
| How will someone verify it? | Compare adjoining frames, then watch the whole route on mobile and desktop with the alternate players. |

Carry this procedure into future templates. Choose the subject, materials and motion separately for each brand. The shared standard is that the visitor can follow what moved, what caused it and where it came to rest.
