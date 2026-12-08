# R00 — Character look development / first render review
Status: R00 prototype rendered offline, awaiting visual direction approval; do not begin R01.

## Reference and composition
Reference: existing credited assets/tung-cutout.webp, blob edbc23582f4b7caa208993c0bcdb1ed859f0fb59. Original is a tall rounded wood log with rich orange-brown grain, sculpted cheek/nose/mouth, oversized reflective eyes, dark brows, thin rounded limbs and a wooden bat. Owner's rejected 09:45:34 recording showed character too small and rigid. Full viewport medium-close-up, neutral direct gaze and lowered bat, no glass or animation yet.

## Render test
An offline C++ CPU ray tracer (analytic 3D ellipsoids, oriented cylinders, curved facial relief, perspective camera, procedural wood grain, three lights, shadow rays, antialiasing) was compiled and executed locally. It produced 540x960 and 960x540 JPEG stills. No source character image was stretched, no generated/external art used and no new browser dependency added. Source and renders supplied separately in ROT67-R00-lookdev.zip in the conversation. They are not production assets or committed render bytes. SHA256 source 1135af1cee976a600ab648bc81d08ab04af9439f64c14c5d24b29a1253914cdb; portrait 880d5c81e41afbf4c9f5081665d408d2badfee765f73bc4ceaa0993f168f1417; landscape a261737ea08725e4a8844b81634567d5bfbe051070fea93e3461af67d3fa2c32.
Reproduce locally from provided source: g++ -O3 lookdev.cpp -o lookdev; ./lookdev 540 960; convert render.ppm r00-portrait.jpg; ./lookdev 960 540; convert render.ppm r00-landscape.jpg.

## Visual review
The portrait actual rendered still improves scale and framing: eyes at upper third, hands and bat visible, wood material responds to directional light. However the assembled analytic primitives produce a more toy-like face, flat cylindrical torso and visibly separate brow/mouth/cheek elements than the original character. Do not approve the likeness merely because the renderer is functional. The scene is a look test, not a production mesh, rig or animation. A better continuous sculpt and coherent material are required; possible next R00 iteration is a faithful code-authored sculpt or separately approved reference-matched art/model approach. No new character asset is authorized yet. No rendered footage or iPhone browser test at R00. Do not claim realistic glass, grip, or runtime verification.

## Delivery decision (pending)
Recommend offline rendered cinematic animation with reproducible scene/rig source for this short fixed encounter, followed by mobile portrait and landscape video/alpha-composite delivery testing; avoids taxing mobile with complex real-time fracture/shadow rendering. Live WebGL remains viable if a suitable rig, lighting, materials and device performance can be established. The current C++ render is an exploration, not the proposed production engine. No final engine selected, no dependency changes, no external asset procurement.

## Protected baseline
- finale.mjs: 5170072563ad22a95eec6fb16ad485b5d03ac82b
- scene-audio.mjs: ffc89eb8c28e06b0ce6f9771d1f9a714f2a1d912
- feed.mjs: d2f6dde86c62799655a06de9d905db09a3b9a26b
- huss-sound.mjs: 93460e0bb7540b3b4cd38c28b7bf7b9be3bc0c39
- pork.mjs: e11549c67b016254e43a5063cf96428b78be6792
- road.mjs: b33acd1f6da0d25a7830c2bcade580a336843ec4
- road.css: e03d49f05c5fd8a9b63ea420485d1938098fc1dd
- index.html: 1541d6bc7eea77fd0ffe8228cde91e950710f24a
- cast/index.html: ef9422bee5baed53d253e407ca755cc7d99e49ec
- now/index.html: f143eca97d442dc33f1cceda91e3d696310c2cdb
- assets/tung-cutout.webp: edbc23582f4b7caa208993c0bcdb1ed859f0fb59
- assets/huss-original.mp3: d120fe61608bfb30410866ba99bd80f771ee9e3b
- assets/huss-intro.mp3: 6c9ab91344563f332e090315ee7669e32b559fa1
- assets/pork-marimba.mp3: a4554424742d01a4e85e5101af722dcd3995c972
- assets/road-confrontation.mp4: ba7792e5277ae2e18172d15c82ac385158b024ac
- assets/road-confrontation.webm: b8f75fd1f3ab869559125b5fa8f1b9fad92de330
Main unchanged, original single-hit finale preserved. No runtime edits. R00 remains open pending owner visual review; next iteration must improve character likeness before rigging.


## R00.1A — eye-only refinement
Actual offline portrait (540×960) and landscape (960×540) renders produced from the original C++ ray-tracer scene. Only the ocular geometry/material changed: narrower dark sockets, subtly different eye heights and sizes, broader dark iris/pupil, cream scleral ring and asymmetric corneal highlights. Brows, cheeks, mouth, limbs, bat, framing and lighting preserved; row-parallel rendering changes performance only. Comparison crop and source supplied in ROT67-R001A-eyes.zip in conversation. Source SHA256 005c88560ead67c782a62232d1e1165d9335b7c419e381fed6d348ca8758b7d3; portrait 33aaa65040debc62931125a8ebea20503cb8979e95da9a009c9702d16d7fdb7c; landscape c64a163d60eacdf365a7b162b468b6a1e2a36303ed731305ce6c5a263bf41d88; comparison 805a23e80ab3e2c9e45f3eeddcbae3912eee62adc9846682623fc97203168f07. Render source/artifacts remain conversation deliverables, not committed production assets. Eye pass rendered; user visual approval pending. R01 remains gated. No runtime changes.


## Superseded by owner review
R00 and R00.1A reconstructed likeness rejected. Do not proceed with the primitive C++ model or additional facial refinements. The existing approved hero studio artwork is the sole canonical appearance. See R00-HERO-AUDIT.md for revised gates.
