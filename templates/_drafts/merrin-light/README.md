# Merrin Light

A page for an invented lighthouse hotel, and a kit for walking visitors through any building. Scrolling opens the tower, climbs its five rooms in one unbroken shot and ends at the lit lamp.

- **Concept:** an architect's section of a lighthouse that comes alive. The front wall slides round, the day ends as you climb, and each room's name is lettered on the cut edge of its floor.
- **Audience and action:** two people looking for somewhere odd and quiet to stay; the page asks them to ask for dates.
- **Look:** chalk-white masonry, a colour for every room, Caslon as on old sea charts, chart magenta for the one action. Below the climb, the boat crossing is a drawn sea chart. No cards.
- **What it adds to the library:** a camera that climbs through a place, with words fixed to the building. It suits hotels, restaurants and homes for sale.

Status: draft. Not in the gallery.

## How it works

- `climb.json` says where the camera stood for every picture, in metres, and how far the front wall had turned. Every picture file also carries a small map of how far away everything in it is.
- `climb.js` uses that map to place each point where the camera's exact spot puts it, and melts the picture before into the picture after. The view never switches from one picture to the next, so nothing snaps, however slowly or quickly someone scrolls.
- `decode.js` unpacks the pictures away from the page's own thread. Safari otherwise stops the page for each one, which shows as stutter.
- A picture file is an ordinary WebP with a second, small WebP after it (the distances) and that one's length in the last four bytes. It still opens in any viewer.
- Words with a `z` in `climb.json` sit at that height on the building and are placed with the same camera. The others fade in and out between `from` and `to`, counted in screens of scrolling.
- Two separate shots: `frames/tall` for phones (21 MB) and `frames/wide` for computers (13 MB). The phone sees two floors at a time, a computer sees one.
- Some pictures load outward from where the reader is, others coarsely over the whole climb, so a jump lands on the right one within about half a second. Until the rest arrive, the view fills in from the few it has.
- At most 12 pictures are held ready, because phones close tabs that hold too many.
- Without WebGL or JavaScript, or with reduced motion, the rooms read as an illustrated page.

## Make another one

1. Change the building: `source/tower.py` has the floors, walls, stair and windows, `source/room1.py` to `room5.py` furnish the rooms, `source/light.py` sets the hour in each, `source/outside.py` has the rock, sea and lamp.
2. Change the climb: `source/path.py` lists where the camera is at each point of the scroll. It works out how many pictures are needed so nothing jumps more than about 3 pixels on a phone.
3. Try a room: `python still.py 2 kitchen.png`.
4. Settle the light once per room: `python bake.py 1` to `5`, about five minutes each. If a lamp leaves bright grains on the walls, `python despeckle.py 5` takes them out. Pictures then share the same light, so nothing flickers.
5. Render: `python film.py tall film-tall` and `python film.py wide film-wide`. It skips pictures that exist, so it can be stopped and started. Expect several hours without a graphics card.
6. Distances: `python film.py tall depth-tall --depth` and `python film.py wide depth-wide --depth`, a few seconds a picture, then `python depth.py`.
7. Pack: `python pack.py ..` writes `climb.json` and the web pictures.
8. `python chart.py ROMAN.ttf ITALIC.ttf ../chart` draws the sea chart.

Needs Python 3.13 with `pip install bpy numpy scipy pillow contourpy fonttools`.

Open the page through a web server (`python -m http.server`), not as a file: it fetches its pictures.

## Sources

The tower, rooms, sea, sky and chart are original and made by the scripts in `source/`. No photographs, stock models or scanned textures are used. Libre Caslon Text and Libre Caslon Condensed are bundled under the Open Font License in `type/`. The place, prices and people are invented.
