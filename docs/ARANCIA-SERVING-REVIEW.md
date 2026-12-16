# ARANCIA serving review

The [integrated preview](../previews/arancia/pour/s04.html) lives on `arancia-pour-rebuild`. The public template and R06 remain intact. The private review site carries the same runtime files with an additional root entry point. Its owner link belongs in the review conversation. Keep the preview out of the gallery until the owner approves the motion and the appearance on real devices.

## Walk through the experience

1. Serve the repository root with `python3 templates/oltre-dolomiti/audit/range-server.py`. Open [the preview](http://127.0.0.1:8080/previews/arancia/pour/s04.html). Let the orange open, then scroll once to follow the condensation and watch the can reform. Use [direct ritual entry](http://127.0.0.1:8080/previews/arancia/pour/s04.html?pour=1) for repeat reviews.
2. Scroll once or press **Pour over ice**. Watch the hinged tab, the opening, the first liquid at the mouth and the camera following the stream. Watch the upper cube as the glass enters, then check the waterline during the fill and the taper at the end. Repeat inputs while filling. The glass must stay on screen after the last drop.
3. Wait until the copy returns. Give a new scroll or press **Take me to the coast**. The lens approaches the same waterline, crosses the surface, and rises into the Cefalù photograph. The closing copy appears after the camera settles. Check **Back to the glass**, replay, Escape and the language switch.
4. Try `?frames=1&sea=film` for the tile decoder and baked coast. Use `?sea=live` to exercise WebGL2 on a capable device. Reduced motion should allow each resting view in sequence without playing the intervening shot.

## Source and delivery

- [Implementation commit](https://github.com/StefanSaladino/website-templates/commit/fa3c9732974f0cde098d2ab2934ba4744b54f38f) contains the runtime, solver cache, material inputs and renderer changes. [Build and validation](https://github.com/StefanSaladino/website-templates/commit/985206b83651a24ac59e920457940a66ef1af940) adds offline reproduction and decode comparisons. [Framing correction](https://github.com/StefanSaladino/website-templates/commit/2c13c0a917d45d7e2626db3d46ed935c80cb1f0c) extends the tilt past the previous left boundary and fixes portrait cropping. Rollback on the branch is `f8b8ddf8`. R06 at `fb992d74` remains the earlier integrated preview.
- S04C uses the S02B camera, the six original moving hulls and the [S03 simulation](https://github.com/StefanSaladino/website-templates/actions/runs/49908282726). The cache is the packed binary from [S04A](https://github.com/StefanSaladino/website-templates/actions/runs/49915039335), pinned by SHA-256. It has 517 states at 60 Hz, derived from the 960 Hz approximation. The final modeled retained volume is 200 mL. This is a parcel model with a hydrostatic pool. The optical surface and runoff are approximations.
- The renderer uses the original can and splash artwork, a stamped aperture with recessed seal and a moving rounded tab. The three S01 inputs contribute local ice detail, advected jet texture, and brushed metal grain. Source provenance is in [s01-sources.json](../previews/arancia/pour/source/s04-assets/s01-sources.json). [asset-manifest.json](../previews/arancia/pour/source/s04-assets/asset-manifest.json) describes extraction. The checked-in PNGs are normalized RGBA copies. Use [s06.sha256](../previews/arancia/pour/source/s06.sha256) for their actual file digests.
- The 1152 px square master preserves the original tabletop coordinates across full-width and portrait views. The controller animates the responsive crop with the movie clock. This avoids a decoder swap on rotation. The renderer adds a 922 px strip of the actual set on the left during the tilt. The right square is always the original shot. The expanded primary is 1728 × 960 H.264 at 60 fps, 6,243,091 bytes. On a tall phone the film continues past the top of the viewport until the last thread of juice clears. Seventeen WebP atlases contain the 259 even-numbered samples at 1008 × 560 px and 30 fps. The extra slots pad the last atlas. The final source pose at 8.6 seconds is rendered again at 1792 px. Keep the final decoded frame visible until the still is ready.
- S05 uses the same rest image for both the viewport and the approach. Foot and mean liquid height are at normalized y = 0.907949585 and 0.294573273. Both come from the last [camera state](../previews/arancia/pour/source/s04-assets/camera.ndjson). For a new waterline, compute `foot = 0.5 + (floor - cameraY) * zoom / 1.36` and `level = foot - (levelMM / 33) * radius * zoom / 1.36`. Update the controller, shader, opening layer and bake script together. A change to the glass, crop or lighting requires a new bake.
- The live coast shader uses the original credited photo. Software rendering falls back to 576 × 1152 and 1152 × 720 H.264 or VP9 encodes. Each has 162 frames at 30 fps. HTML handles the text fade after the 5.4-second crossing. If neither renderer is available, the credited photo remains reachable.

## Reproduce the build

Use Linux, g++ with C++17 and OpenMP, patch, gzip, Python 3 with NumPy, SciPy and Pillow, ImageMagick, FFmpeg with libx264, libvpx and libwebp, Node and the repository's Playwright browsers. This build used g++ 14.2, FFmpeg 7.1.6 and ImageMagick 7.1.1. Use a clean working tree because the full build replaces the preview media. The original S02B and gallery source files stay untouched.

```bash
p=previews/arancia/pour
d="$p/source"
sha256sum -c "$d/s06.sha256"
CHECK_ONLY=1 bash "$d/build-s04c.sh" /tmp/arancia-check
bash "$d/build-s04c.sh" /tmp/arancia-master
(cd components && npm install --no-audit --no-fund --package-lock=false && npx playwright install chromium webkit)
node "$d/render-s05.mjs" /tmp/arancia-coast
python3 "$d/check-s06.py" /tmp/arancia-master/master
node "$d/test-s06.mjs" /tmp/arancia-tests
```

The primary H.264 test requires stable Google Chrome. The bundled Chromium shell is used for the WebP alternative. The bake uses the installed Chromium by default and accepts `CHROME_BIN` for a compatible headless shell. Stop any existing server on port 8080 before running the browser tests. The full PNG sequence is generated in scratch, outside Git. Review differences before replacing any recorded checksums.

## Verification

The rest-plate rebuild produced a pixel-identical image on the build host. The full camera export matched the original build. [Delivery measurements](../previews/arancia/pour/source/s04-assets/delivery.json) include decoded frame counts and mean absolute differences in 8-bit channel values. Final pose errors against the high-resolution plate were 1.79 for the primary and 1.24 for the sheet. Eight spread-out sheet samples compared with the master were within 1.80 on average per channel at each sampled frame.

The interactive check covered scroll into the can, extra scroll while filling, the glass hold, a new scroll to Cefalù and Escape to return. A one-frame gap at the glass handoff was corrected by pre-decoding the still and overlapping the final frame. The repeated check showed the held glass as the copy appeared.

### Browser checks on December 16, 2026

[All five cases passed](https://github.com/StefanSaladino/website-templates/actions/runs/49921422436) on the framing correction at `2c13c0a9`. Each ran against the checked-in route on a local range server. No page errors or failed local HTTP responses were recorded. The run includes screenshots and `full-regression.json`.

| Browser and viewport | Pour | Coast |
| --- | --- | --- |
| Stable Chrome, 1366 × 768 | H.264, 517 frames reported, 3 dropped | H.264 |
| Chromium, 844 × 390 | WebP frames | WebGL2 with SwiftShader |
| Chromium, 390 × 844 with rotation | WebP frames | VP9 |
| WebKit, 1366 × 768 | Automatic WebP fallback | H.264 |
| WebKit, 320 × 568 with reduced motion | Resting views | Still photo |

The tests cover English and Italian, extra input during the pour, the glass hold, a separate coast gesture, return, replay and cancellation. Inspect the source opening and first ice contact at normal speed. The ice still has angular highlights and the first sheet of liquid over the top cube is an approximation. The automated runs cannot establish perceived smoothness on a physical phone. Check the first load and replay in iPhone Safari, rotate during the pour and verify that a quick swipe cannot skip the glass. Confirm that the final copy waits for the sea to settle.

The owner-only preview uses the tested runtime and a separate root entry point. The gallery stays on its existing release pending visual and device review.
