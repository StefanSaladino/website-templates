# Affogato al caffè

[Open the gallery preview](https://stefansaladino.github.io/website-templates/templates/affogato/)

Scroll or drag to prepare the dessert, choose a chapter, or play the 12-second film. Italian and English share the same shot. The recipe adjusts ingredient quantities by serving. Sound starts off. Reduced motion opens the finished dessert and the recipe.

## Playback

Serve this directory over HTTP. All paths are relative except the public metadata. Keep the filenames and case intact.

- The canvas draws a moving region over the still glass. The 30 dolce bundles contain the base sequence. The 30 mezzo bundles supply intermediate frames. Each holds 12 WebP images. Regenerate the byte offsets in `frames.js` whenever a bundle changes.
- `frames-cache.js` prioritizes the frames around the playhead. It can skip intermediate frames on constrained connections and decode on the main thread if the worker is unavailable.
- `pour.mp4` carries the synchronized soundtrack for continuous playback. `foley.js` uses `affogato.mp3` for interactive cues after the visitor enables audio. Test switching between playback and scrolling with sound on and off.

## Assets

The glass and lighting come from artwork generated for this study. The gelato, espresso and garnish sequence was rendered for the project. The gallery uses the finished dessert image from the social card. The sound effects were generated and edited for this sequence. Cormorant Garamond and Bodoni Moda are served locally with their SIL Open Font License files.

## Review

Enter through the gallery, scrub in both directions, play to the end, replay and open the recipe. Check the language switch, serving controls, keyboard navigation, reduced motion and portrait layout. This preview remains outside the configurator.
