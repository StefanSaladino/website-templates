# Tarrowby chair

A product page for an invented chair maker, and a kit for making more pages like it. Scrolling runs one unbroken shot forwards and backwards while real page titles change with it.

- **Concept:** a chair that is a flat-lay of parts at the top of the page and a finished, oiled chair at the bottom.
- **Audience and action:** people buying one good dining chair; the page asks them to order it.
- **Look:** one tomato-red ground, pale ash, heavy slab lettering, a joiner's rule for progress. No cards.
- **What it adds to the library:** a film that visitors play with the scroll, and a repeatable way to build the next one.

Status: in the main gallery since 2026-12-29. The old draft address redirects here.

## Make the next one

You need Node 18+ and ffmpeg.

1. Copy this folder and rename it.
2. Get one unbroken shot: Google Flow (use [PROMPT.md](PROMPT.md)), a phone on a tripod, or a 3D render.
3. Run `node make.mjs your-shot.mp4`. It cuts the pictures in two sizes, matches the page colour to the footage and updates the page. If it warns that the scroll will look stepped, see [Smoothness](#smoothness).
4. Open `scene.json`. Set `"fit": "cover"` for ordinary footage that fills the frame, then write your titles and the frame each one starts on.
5. Run `node make.mjs` again, serve the folder (`python -m http.server 8080`) and scroll.

Then change `styles.css` and the sections under the film in `index.html`, so the new page has its own look.

## scene.json

| Setting | What it does |
| --- | --- |
| `chapters[].from` | The frame a title belongs to. The next chapter's `from` ends it. |
| `chapters[].scroll` | How many screens of scrolling the chapter lasts. More is slower. |
| `chapters[].title`, `text`, `label` | The large title, the sentence under it, and the name on the rule. |
| `hold` | Extra scroll at the end, so the last frame rests before the page moves on. |
| `fit` | `float` for an object on a flat ground; `cover` for footage that fills the screen. |
| `camera.wide`, `camera.tall` | Where the picture sits and how close it is, by frame, for wide and tall screens. |
| `wide`, `tall` | Frame size in pixels and quality. `tall` is what phones download. |

## Smoothness

A slow scroll shows every gap between two pictures. What matters is how far things move from one picture to the next: under about 5 pixels on a phone looks smooth, 20 looks choppy.

- **Aim for a new picture every 12 pixels of scrolling or less.** Ten screens of scroll need about 600 pictures. `make.mjs` takes as many as the clip holds, up to that, and warns when there are too few.
- **Too few pictures?** In this order: film or render at 60 pictures a second, use a longer or slower clip, shorten the `scroll` numbers, or run `node make.mjs shot.mp4 --fill`, which has ffmpeg draw the in-betweens. Check those on thin and fast parts, where they can smear.
- **Uneven films.** `frames` counts the film in steps, and `between` says how many pictures each step holds. `make.mjs` writes it. For a folder of pictures, name them by position: `0011.png`, `0011.500.png`, `0012.png`. Chapters and camera keep using steps, so adding pictures never moves a title.
- **Judge it on a phone, with a flick.** People flick through a page like this at 1,000 to 4,000 pixels a second, so test that as well as a slow drag. A chapter whose parts fly far needs a longer `scroll`.
- This film has 240 steps and 724 pictures. Steps where a part flies in hold up to 8, the resting end holds 1.

## How it works

- `scroll-scene.js` turns scroll position into a frame and draws it on a canvas. It loads every 24th picture first, then every 8th, 4th and 2nd, nearest to the reader first, so scrolling works before the download ends.
- The film follows the scroll like a weight on a soft spring, so it never starts or stops abruptly, and a hard flick plays out over a few more moments instead of leaping. `SMOOTH`, `FASTEST` and `EVEN` in `scroll-scene.js` set how soft, how fast and how evenly.
- It works out which picture each coming screen refresh will need and decodes exactly those. A slow device plans for every second or third refresh, because even steps look smoother than uneven ones.
- Frames stay compressed in memory. At most 28 are decoded at a time, because phones close tabs that hold hundreds of full-size pictures.
- Scrolling a video file directly was rejected: a video has to decode from its last full frame each time it jumps, and running it backwards is the worst case.
- With reduced motion, or without JavaScript, the same chapters read as an illustrated page with one still each.

## This shot

`source/chair.py` builds and renders the chair with Blender's Python package (`pip install bpy numpy`, Python 3.13): `python chair.py --out frames-raw --frames film --h 1280 --samples 10`. It measures how far the parts travel and adds in-between pictures where they move fastest. `source/ground.py` puts the transparent renders on the page colour: `python ground.py frames-raw frames-ready`. Then `node make.mjs frames-ready`.

The chair, wood and cord are original and generated by that script. No photographs, stock models or scanned textures are used. Rokkitt and Hanken Grotesk are bundled under the Open Font License in `type/`.
