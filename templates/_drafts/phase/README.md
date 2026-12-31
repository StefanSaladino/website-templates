# PHASE

Draft V4. Open [PHASE](./index.html) over HTTP from the repository preview. This draft is separate from the gallery.

A botanical gin and tonic in seven settings. Scroll, drag the slider, play or select a chapter. The Citrus chapter starts with the first drops of lemon and changes to Bloom as the last blue dissipates. The screen reader description follows the chapter. Reduced motion opens on the finished drink.

## Playback

The scene positions, camera movement, animation and chapter text all derive from the same reversible playhead in phase.js. The pace table assigns each transition enough scrolling distance independently of the duration of its pour. The glass remains on a separate transparent canvas throughout. The relatively short chapter transitions use a slower playback speed.

Each of 69 banks contains every third exposure in an 18-frame interval. Update film, map.js and the two posters together. Increment the asset queries in index.html and phase.js when publishing a new render. No runtime third-party requests are needed.

## Rebuilding the film

Use C++17, OpenMP, FFmpeg, libwebp.so.7 and Python 3.9 or newer. Run from this directory with WORK set to a scratch directory outside the repository. The check command verifies the motion history, published bytes and independent reverse seeks using the same renderer binary.

    export WORK=$(mktemp -d)
    bash source/render.sh 0 413
    python3 source/pack.py
    python3 source/check.py

The hollow bowl uses inner and outer surfaces of revolution with separate curvatures above and below the widest point. The ray tracer samples the local set through the glass and the moving ice. The renderer loads a deterministic precomputed history for the glass. A partial render uses the same previous states, so scrubbing backward and seeking reproduce the same motion.

## Physics

- physics.cpp integrates translation and rotation at 14 substeps per exposure. Samples of each rounded cube resolve contact against the other cubes and the interior of the bowl. Submerged volume and the centre of buoyancy are estimated on a 4 × 4 × 4 grid.
- pour.h casts the jet against the moving cubes and fill level. Three paths trace the upper ice surface, fall from its edges and drive damped surface ripples. The splash particles are ballistic.
- mix.cpp advects a two-dimensional concentration field. The three projected ice shapes change the flow, and each lemon drop pulses the source. The renderer samples the result at several depths before blending to uniform absorption.
- carbonation.h grows bubbles at sites fixed to the glass or moving ice. Released bubbles rise with drag and are displaced by nearby faces. moisture.h merges exterior droplets by volume and moves the larger drops downhill.

The collision and buoyancy solver uses approximate shapes and tuned forces. The liquid height, current, splash geometry and mixing duration are art directed. This is a visual simulation, with no full volumetric fluid solve.

Seven generated set photographs in sets provide the backgrounds and lighting. Source material studies in source/materials supply local fracture detail for moving ice, condensation highlights and the colours and cutouts of the curved garnish surfaces. The three local fonts include their open font licenses.
