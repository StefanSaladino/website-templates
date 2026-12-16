# R02 material validation and integration gate

This record is for the isolated R02 material study, not the published site. R01 camera approval is treated as permission to proceed with materials; the complete D3 draft and R01 review page remain unchanged.

## Render history

- Run 49726165284: initial Cycles comparison produced more convincing glass thickness, but pink studio, broad white reflections and noisy transmission. Not visually approved.
- Run 49727163983: revised cyclorama and optics technically passed, but the drink lost much of its visible coloration and the studio still did not match the original burgundy. Not visually approved.
- Run 49729416034: replace Boolean-displaced volume with reconstructed closed static liquid meshes; deepen burgundy, improve absorption and transmission ray depth. Geometry export passed; visual render pending at time of this entry.

## Independent geometry check

Using geometry.json from run 49727163983, the same .6 mm field spacing, .18 mm radial clearance, .15 mm base clearance and .12 mm hull clearance as the current reconstruction, evaluate the convex halfspace field and marching-cubes zero contour. Compare the signed tetrahedral mesh volume against the saved pooled volume. Count sorted undirected triangle edge incidences; every edge must have exactly two incident faces.

| Source frame | Cache pooled mL | Reconstructed mL | Ratio | Triangles | Non-manifold edge count |
|---|---:|---:|---:|---:|---:|
| 216 | 108.5811 | 103.4877 | 95.309% | 263972 | 0 |
| 444 | 200.0000 | 192.5396 | 96.270% | 374030 | 0 |

These results pass the provisional static mesh ratio gate .85–1.15. This is not exact mass conservation: the render geometry deliberately has clearance, and the cache itself uses an approximate hydrostatic capacity calculation. Zero non-manifold edges supports a closed triangle surface but does not guarantee absence of self-intersections or perfect dielectric interfaces. Do not modify the simulation to match the optical approximation. The current reconstruction is a static pooled-liquid study, not the airborne jet, a dynamic fluid surface or final production mesh.

## Material review and next integration decisions

Compare actual R01 and third-pass stills at frames 84, 216, 444. Check rim thickness, clear irregular ice with restrained internal scattering, visible waterline and orange absorption, contact and reflection, silhouette, consistency of hue in the studio. Reject over-dark liquid, disappearing fill, pink backdrop, dominant white bars, visible geometry gaps, or noise. Retain the old preview if any gate fails.

If the material study is visually acceptable, build a short *full-scene* proof before a full render. Include the original label on a properly dimensioned can, the same camera gates and actual nozzle/parcel transforms. The glass-only study does not include the can or jet. Choose one coherent scene lighting model and preserve the original upright plate; do not paste a glass cutout over a separate animation or use a crossfade between incompatible scenes. A camera-independent material comparison cannot establish the actual dry/flow/rest handoffs.

Prefer a small set of matched full-scene keyframes followed by a short temporal test covering first impact and withdrawal. Evaluate real render time and temporal sampling noise before choosing the production engine. For a Cycles production path, use a build with supported denoising or otherwise demonstrate acceptable temporal stability and cost. Retain exact source-space registration and verify encoded color, fallback cadence and end-plate geometry. No change to D3 or R01 media until the next explicit checkpoint.

