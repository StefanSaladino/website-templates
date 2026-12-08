# R00 reset — reuse the approved hero Tung
Status: source/architecture audit completed. Owner rejected reconstructed C++ face and explicitly identified the already-approved hero character as the visual reference. No new art, rig or production runtime changes in this pass.

## What the actual site uses
- Home index.html references assets/tung-studio.webp (1086×1448) in the static poster and loads awakening.mjs?v=coast-d066.
- ASSET-PROVENANCE.json studio_asset records an expressly owner-authorized generated render of Tung, optimized WebP; underlying character commercial rights not established. C01 and C02 in SECTION-01-PRODUCTION.md document owner approval. Preserve exact pixels and alpha at rest; no redesign or facial edits.
- awakening.mjs imports the existing vendored Three.js and uses THREE.TextureLoader, SRGB texture, a MeshBasicMaterial with alphaTest .035, a custom moving key/fill/rim shader, and THREE.PlaneGeometry(W,H) where H=4, W=3. It is a perspective-rendered image plane, not a skinned mesh, GLB or skeletal character. Existing movement is camera dolly, small plane yaw, lateral parallax and lighting. It does not animate limbs or provide an independent hand.
- The hero already solves studio atmosphere, procedural slate floor, source-image reflection, contact darkening, responsive camera/FOV (46 mobile, 43 desktop), measured pupil target (454,230), static/reduced-motion fallback and WebGL context-loss handling. Reuse those principles in a separate finale renderer; never import awakening.mjs directly (it is bound to the homepage runway, exhibition, coast and navigation).
- Current finale button points at assets/tung-cutout.webp (1170×1180), a source-derived mask of the original meme, NOT the hero artwork. finale.mjs uses old source-specific SVG arm/bat clips and an inverse body mask, endpoint transforms, procedural canvas glass and shared audio2. These coordinates cannot be reused on 1086×1448 studio artwork. Keep existing single-hit finale on main as fallback.
- exhibition.mjs demonstrates existing image-space displacement masks and separate depth planes; these are useful precedents for a localized texture-preserving deformation rig, not proof that Tung has one.

## Locked visual direction
Use exact hero tung-studio.webp as canonical identity; no new character, no new eye, mouth, wood texture, or C++ primitive sculpt. At rest the character should match source pixels; any scene lighting must be bounded and approved. The head/face is protected from warping. Preserve proportions, retain original bat and hand appearance, use real perspective and coherent contact. The previous hero is a still image, so an articulated 2.5D source-derived rig and/or matched local hand geometry remain to be developed and approved; do not describe this as a preexisting 3D skeleton. Do not stretch an entire limb or enlarge the static hand as a substitute for forward articulation. If a source-derived pose cannot satisfy visual approval, stop and propose an explicitly approved localized solution for the missing limb view, not a replacement character.

## Revised first gates (supersede the old R00/R01 character reconstruction)
1. R01a — full-screen neutral composition using the exact hero PNG/WebP pixels; compare to original, full-screen portrait and landscape. Reuse the existing perspective and lighting principles in an isolated preview. No movement, glass or audio. Actual rendered still or deployed preview required.
2. R01b — source-coordinate contour and landmark study on the hero artwork: bat-side shoulder/elbow/wrist/grip, free shoulder/elbow/wrist, hips and feet. Keep face/head immutable. Inspect alpha, hand/bat boundaries and occluded torso areas. Create clean plate only where necessary, derived from source pixels. Show neutral reconstruction and overlay diagnostics; no duplicate bat or seams.
3. R01c — static raised-bat pose using source texture with mesh deformation/segmented joints and a rigid attached bat. Render and approve silhouette, hand grip, elbow/shoulder connection, and face identity. No swing animation yet.
4. R01d — static open-hand feasibility study, with anatomically credible wrist and matching wood material. Only use local hand-specific geometry/approved assets if needed; no face replacement. If front-facing palm cannot be reproduced from the image, disclose missing view and obtain separate visual approval before going further.
5. R02 and later — retain the existing detailed movement gates one at a time, each with an actual rendered preview. Glass gets an independent material-only gate using optical reflections, refraction/contrast, variable microcracks, real irregular rim thickness and physically authored or simulated shards. Grip needs physically credible occlusion and camera perspective. Three hits and return narrative unchanged.
 
## Production and review constraints
The main branch stays on the approved single-hit ending. New preview must be independently accessible, phone fullscreen, no changes to hero, existing assets, road/pork/feed or shared audio2. Owner approves each rendered gate before proceeding. No final live engine or video delivery decision yet; existing Three.js is the low-friction first candidate for source-preserving spatial composition, while offline rendered local glass/hand elements can be considered if needed. Runtime/performance and visual tests pending; this is a source audit only. No new generated art or externally sourced asset authorized.

## Inspected source blobs
- awakening.mjs: 47563212f641709112a96570493f394d9c47e522
- assets/tung-studio.webp: 1acc4cfbc66117814c391e9decb3247e6a82b9b9
- finale.mjs: 5170072563ad22a95eec6fb16ad485b5d03ac82b
- scene-audio.mjs: ffc89eb8c28e06b0ce6f9771d1f9a714f2a1d912
- exhibition.mjs: c1c913145dd43c86482e90ab241644a03bf90d2a
- style.css: 9d35a4203483aeb7749adc269210b34043bedcbd
- index.html: 1541d6bc7eea77fd0ffe8228cde91e950710f24a
- assets/tung-cutout.webp: edbc23582f4b7caa208993c0bcdb1ed859f0fb59
