# PHASE

Draft V5. Open [PHASE](./index.html) over HTTP from the repository preview. This draft is separate from the gallery. V4 is in the repository's history (commit 7922dbd).

A botanical gin and tonic in seven settings. Scroll, drag the slider, play or select a chapter. The Citrus chapter starts with the first drops of lemon and changes to Bloom as the last blue dissipates. The screen reader description follows the chapter. Reduced motion opens on the finished drink.

V5 keeps V4's composition, settings, copy, timing and choreography. The glass, ice, drink, pour, lemon and garnish are rendered again, the counter has a real shadow and coloured light in place of the drawn caustic, and a new player moves between pictures without steps.

## Playback

The scene positions, camera movement, animation and chapter text all derive from the same reversible playhead in phase.js. The pace table assigns each transition enough scrolling distance independently of the duration of its pour. A damped spring follows the finger and must keep its speed between scroll events: resetting it there makes the drink lag and then leap.

Play goes on as long as there is a picture close by on either side (`can()` in film.js). Where a lot happens in a short time, not every picture is opened, so never make Play wait for one exact picture: it may never come.

The glass is as large as the words allow. `MOST` in phase.js is the limit (1.2 times the widths in `chapters` on a phone, 1.08 on a wide screen); `room()` takes it back on phones where the lines above would come too close to the rim or the flower. `STAND` is how low it stands. On a wide screen anything above 1.08 cuts the falling peel at the top edge.

Nothing may be decoded, laid out or repainted in the middle of a change of scene, because a phone drops frames exactly there.

- `film.js` draws the whole stage in one WebGL canvas: the two sets in view, the light on the counter and the glass. Between two pictures of the glass it melts one into the other. Where something falls fast it moves both along first (`drift.bin`), so nothing steps or shows double.
- `unpack.js` opens the pictures in two workers with Google's WebP decoder, built for the web as `open.wasm` (150 KB, source in `source/webp`), and passes them on as plain bytes: picture objects handed over by a worker arrive black in Safari's engine. Opening them through a canvas left six megabytes of waste per picture, which made memory climb and the phone stop to clear it. Now the same few blocks are used again and again, and a picture stays in its stored form (brightness, and colour at half the size; the sets too) until the graphics chip finishes it. A refresh sends at most three quarters of a picture to the graphics chip. When someone scrolls faster than the pictures can be opened, it opens every second, fourth or eighth one, evenly.
- `film/` holds the 725 pictures (25 MB in all) in small bundles, each with every fourth picture of a run of 24. They are kept on the visitor's disk (the browser's cache storage), and only the bundles near the reader sit in memory. The bundles around the reader load first, then one of every four over the whole film, then the rest. A picture is an ordinary WebP: colours on the left, how solid each point is on the right.
- `sharp/` holds a copy of every second picture at one and a half times the size (840 by 2100, about 90 KB each, 32 MB in all). When the scroll comes to rest the page settles on the nearest of these, fetches that one and fades it in, so only the pictures someone stops on are ever downloaded. Three at most are held at a time. Visitors in data-saving mode and small, coarse screens (glass under 400 dots wide) skip them.
- `drift.bin` (0.5 MB) says how everything travels between neighbouring pictures where ice or garnish falls (`held` in map.js). The page moves both pictures along before it melts them, so falling things move at every screen refresh instead of stepping from picture to picture. The pictures themselves are untouched, and without the file the page holds the nearest one, as before. When the scroll pauses, the film runs on to the next picture with a sharp copy, always the way it was going.
- `sets/large/` holds the first six set photographs at twice the size for the canvas: enlarged from the 1024 wide originals, with cleaner contours and fine grain, nothing added. Serve keeps its original, which is larger and soft by design.
- `map.js` lists the moment of every picture, which steps are fast, and where each picture sits in its bundle.
- The titles stand ready in eight blocks that only move and fade. On a phone a title appears above the glass once the new set is behind it. The section screen readers use is separate and follows when the scroll rests.
- `place()` in phase.js repeats the numbers of phase.css for the sets and their soft wash. Change both together.
- The page's own pictures of the sets, `counter/` and `stills/` stand in while the film loads, and without WebGL.

Raise `version` in phase.js and the asset queries in index.html together when publishing a new render. No runtime third-party requests are needed.

Memory, measured in Chromium at phone size over an empty tab, scrolling through once: about 420 MB at most with this player and the sharp pictures, 720 MB before it. Opening the page downloads about 27.5 MB.

## Rebuilding the film

Use Python 3.13 with `pip install bpy numpy scipy pillow numba opencv-python-headless`, a C++17 compiler and several hours without a graphics card. The scripts in `source/` use fixed folders: scratch files in `/home/user/work` and this repository in `/home/user/website-templates`. Replace both paths if yours differ.

1. `physics_fine.cpp` settles the ice, `export.cpp` writes ice, dew, bubbles and pour for any moment. Both use V4's headers.
`turn.py` turns the first two cubes a little as they fall, so they read as cubes.
2. `python plan.py` chooses the moments: close together where things move fast on a phone, further apart where little does. Run the exporter for all of them.
3. `python dye.py 269` lets the lemon fall through the gin: a small three-dimensional flow that carries 2.3 million points, so threads stay fine.
4. `python drink.py out.exr 201 1 32` renders one moment. `python film.py OUT 1.25 20 2` renders every moment that is missing, coarse first, and can be stopped and started.
5. `grounds.sh 0 60 201 ...` renders the counter with and without the drink; `pools.py` turns the difference into see-through pictures.
6. `python jumps.py` points out single pictures that differ from their neighbours. Look at those before packing.
7. `python pack.py FRAMES SITE 44` writes `film/`, `map.js` and `stills/`.
8. For the sharp copies: `AT=.018 python film.py HI 1.875 13 2`, which can be stopped once every second picture is there, then `python match.py` (does each show the same moment as the film?) and `python pack_fine.py HI SITE 72`. `still.py` takes the sampling grain out of the clear glass.
`python drift.py FRAMES SITE` writes `drift.bin` from the same renders as `pack.py`. Run alone, it compares made-up in-between pictures with real ones.
9. `python enlarge.py sets/3.webp sets/large/3.webp` enlarges a set.

Look for the drink's colour, the light bars behind it and the strength of the set in `CARD` and `ROSE` in drink.py. The shapes are in geo.py, ice and dew in extras.py, the pour in pour.py, the flower and peel in garnish.py, light and settings in scene.py.

## Sources

Seven generated set photographs in sets provide the backgrounds and lighting. The viola's petals come from the generated study source/materials/bloom.png, bent and lit in the scene; the lemon peel, glass, ice and drink are modelled. The three local fonts include their open font licenses.

## Tested

In Chromium and in Safari's engine (WebKitGTK), at phone and computer sizes: every chapter, slow scrolling and quick flicks, buttons, keys, play, the recipe, a turned phone, reduced motion and no WebGL (the last ones in Chromium only). Not tested on a real iPhone.
