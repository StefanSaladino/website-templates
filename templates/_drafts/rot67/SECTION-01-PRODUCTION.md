# ROT / 67 — Triple T / Section 1: The Reveal
Status: A01 implementation / first creative review pending. Owner explicitly requested overwrite and return to the original luxury beverage/product campaign reference. S1d night-watch checkpoint remains in Git at 3ea193f9df018799848371d7441b8071faa4d695. No separate live route required. Other sections and transitions are frozen until approval.
## Creative contract
Tung is an icon, not a simulated actor. No village, road, ground plane, walking, anatomical rig or literal character turn. The subject is the joke; the craftsmanship is not. Preserve original existing artwork, no new generated character images. Use actual world-space geometry to create depth, not flat picture cards. One continuous abstract amber/black composition.
## Five anchors
0% — Black emergence: silhouette readable but dim, minimal haze, glints; no readable large type.
25% — Recognition: controlled light sweep reveals original face, wood and bat. First sculptural forms emerge. Strong subject silhouette, not a screenshot of a street.
50% — Monumentality: three extruded TUNG words at separate depths; one nearer plane, two behind hero. Curved metallic ribbons, a restrained number of fragments and dust at actual world positions. Clear hero, large scale.
75% — Crescendo: provisional tighter composition, changing scale and stronger lateral ribbon and type motion. Refine after first three anchors approved.
100% — Confrontation: provisional held close hero and HE SEES YOU, warm cream/amber. No walking or rotation payoff. Refine after mid-scene review; handoff into 6/7 is a later milestone.
## Production specification
Renderer: pinned locally vendored Three.js 0.180.0 / WebGL. Actual alpha-cutout original Tung image on a world-space mesh with restrained yaw, no synthetic new viewpoint. Shader modulates original pixels with warm light sweep, edge highlight and exposure; no replacement image. Art remains 2.5D.
Depth: background procedural light field; rear halo and two extruded type planes; subject; front letter plane and curved foil strips crossing at different z coordinates; restrained geometric fragments and dust. No literal floor or environmental reconstruction.
Materials: metalness, clearcoat and directional lights on beveled glyphs/ribbons; dark warm shader gradient; original RGB source retained. Procedural graphics are geometry and lighting, not newly generated imagery.
Motion: deterministic scroll mapping to five eased anchor values; camera focal distance, lighting, typescale and opacity, ribbons and fragment position. Ambient dust subtle and stops rendering when page hidden or offscreen. No audio or flashing. Reverse scroll supported.
Typography: TUNG extruded custom glyphs in WebGL, editorial metadata and final statement in DOM. Actual text alternative and focusable link, abstract poster when WebGL/JS unavailable or reduced motion. Mobile camera field of view and independent word positioning.
## Phases / gates
A01 — Foundation + recognition + monumentality; provisional later anchors preserve full scroll continuity. Implement and publish unlisted preview only after smoke tests; inspect actual 0/25/50 captures and obtain owner creative approval.
A02 — Refine composition/materials, choreograph crescendo and final HE SEES YOU. No return to environment simulation.
A03 — Resolve final held frame and cinematic handoff to next scene; approve desktop/mobile, static fallback and performance. Only then begin Section 2.
Checks: real WebGL rendering and shader errors, 1440/390/320 widths, monotonic camera distance, original asset provenance, anchor state and reverse scroll, navigation and reduced/no-JS fallback. Automated checks are not a substitute for actual visual approval. Keep public Pages draft unlisted; no gallery registration until approval. No commercial character-rights clearance implied.
