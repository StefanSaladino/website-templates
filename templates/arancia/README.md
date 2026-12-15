# ARANCIA · Summer in a sip

A fictional sparkling blood orange drink. The English and Italian experience at [the gallery route](./) builds on the approved A04.1 cut at ecb8228. The unlisted A04.1 link stays available for comparison.

**Developing the next animation?** Start with the [ARANCIA animation guide](../../docs/ARANCIA-ANIMATION-GUIDE.md) for the scroll behaviour, rendering exercises and visual checks. The playback notes below describe the current gallery release.

## Playback

The orange film ends on a chilled can. Scroll once or use **Follow the drop**. The bead lands, the can reforms, then the pour starts automatically. The stream narrows as it falls, strikes the ice and fills a fluted tumbler. A second downward gesture during the pour queues the crossing to Cefalù. The rim dissolves into the wave before the camera submerges. The closing copy waits until the shoreline has settled.

The back control returns to the full glass. Replay the ritual to see the drop and pour again. Reduced motion presents the stills and skips the crossing. If a movie stalls or inline playback fails, the product shots can switch to local WebP sheets. The sea uses WebGL 2, with portrait and landscape renders for software or unsupported graphics and a photograph if neither player can run.

## Reproduction and checks

Serve the repository from its root with HTTP range support. Run `npm run build` and `npm run check:arancia` from `components` with Playwright Chromium and Python 3 installed. Set `BROWSER=webkit` for the WebKit pass. The optional `BROWSER_PATH` selects a local executable. Use `?frames=1` for the alternate product player and `?sea=film` or `?sea=live` to exercise the crossing.

The generated media is checked in. To rebuild locally, run the following from this directory with a C++17 compiler, OpenMP, ImageMagick, FFmpeg with libx264 and libwebp, and Playwright Chromium. Make the Playwright package available to Node via NODE_PATH when installed in components.

```sh
bash source/build.sh
bash source/frames.sh
bash source/pool.sh
bash source/serve.sh
NODE_PATH=../../components/node_modules node source/sea.cjs
```

## Media

[Sunset on Cefalu 1](https://commons.wikimedia.org/wiki/File:Sunset_on_Cefalu_1.jpg) by Ghost-in-the-Shell is used under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The photograph is cropped, colour graded and sampled for animated water and reflections. The page includes the credit in both languages.

The orange, splash and can artwork are generated concept illustrations. The glass, ice, pour, drop and liquid animation use custom rendering code. The opening thumbnail is an in-browser capture. Bodoni Moda and DM Sans are bundled with their Open Font License files in `type/`.

## A05.1 — continuous studio pour

The reference footage is for studying liquid motion only, not embedded in the experience. The serving shot remains in the branded studio with the original ARANCIA can. The taller highball, integrated flow envelope, gravity-driven jet, local impact depression, ripples, ice runoff and foam are rendered together. Serving shot: 8.5 seconds. The glass still and both sea transition films are rebuilt from the same final plate. Visual approval remains pending.
