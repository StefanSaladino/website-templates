# Continuous serving ritual — checkpoint log

The controlling reference remains [the animation guide](../../../docs/ARANCIA-ANIMATION-GUIDE.md). The gallery is not a deployment target for this branch.

| Checkpoint | Status |
| --- | --- |
| D0 gesture and timing proxy | Superseded by D1 in the unlisted preview |
| D1 dedicated dry lift | Render, opening-plate comparison, Chromium and WebKit passed; promoted to draft |
| D1.1 optical refinement | Rendering, continuity and browser checks passed; held back because the ice became too frosted and flat |
| D2a exact emitter and first-contact registration | Passed: 100% ice contact; 0% rim misses; 52 ms first impact; 10.993 mL accounted |
| D2b coupled fluid/ice dynamics | Passed: 200 mL retained, zero recorded spill, 361 frames, 0.994 mm maximum ice-wall excursion |
| D2c integrated pour and filled-glass rest | Passed D2c source handoff and render; optical refinement and in-page validation under D2d |
| D2d continuous serving | Passed six browser cases, recovered exact tested assets, promoted to draft |
| D3 glass-to-coast continuity | Original render/navigation passed; corrected shader and runtime audits passed independently; consolidated build pending |

D1.1 and D2a work in separate branches so a new simulation check does not cancel the optical render. D2a must not replace the preview media.

## D2a verification

The old five-piece rounded-box simulation cannot be blindly attached to D1's six photo-calibrated ice hulls. Compile the existing dry renderer and export its exact final nozzle with `dry --registration <texture-directory>`. The register-pour.py diagnostic uses that projected mouth, the shared calibrated ice geometry, a finite aperture and a fixed gravity integration step of 1/960 s. It searches a bounded set of launch velocities, freezes one, then measures collision outcomes for the first 0.35 seconds of emission. It is not a runoff, fill or buoyancy simulation. The diagnostic's accounted volume is terminal volume at first contact, not liquid collected inside the glass.

Before D2b, inspect first-contact position, rim misses and the projection residual. Retain the D1.1 optical review and reconcile its generated media before combining branches. For D2b, keep the same six initial poses and glass dimensions, solve rigid motion and runoff without an initial snap, track conserved volume and sample transforms at 48 fps. No new pour should start automatically after the upright rest.

## D2b verification

The new coupled-pour.py diagnostic uses the registered nozzle and all six calibrated convex hulls, with MuJoCo rigid-body contact, fixed 960 Hz integration, conservative parcel mass tracking, collision impulse transfer, wet-film drainage approximation, displaced-volume waterline and buoyancy. Export 361 states at 48 fps for the 7.5-second test. The initial pose is the exact dry pose; rigid-body motion begins on impact. The full run must account for ~200 mL and pass retention, spill, wall excursion and nonzero ice motion checks. This is not a final free-surface solver or approved imagery. No preview media may be replaced from this read-only workflow.

## D2c integration

Use the successful D2b run 49698214150 and the exact D1 optics in the current draft (D1.1 was held for visual quality). pack-pour-cache.py transforms all 361 sampled states into the original renderer coordinate convention, with the six rigid rotations, parcel volume, position and velocity, and pool height. integrated-pour.cpp evaluates moving convex intersections and approximate front/rear optical attenuation, reconstructs the projected jet from parcel thickness and a short exposure, holds the registered mouth until flow ends, then withdraws the can after 5.18 seconds. Source-space first frame must match the final dry frame; 960-square 48 fps video and 24 fps fallback sheets must validate. This remains a simplified ray/parcel optical model; cosmetic carbonation and approximate meniscus are not physical multiphase solutions. No site media changes until actual render and browser review pass.

## D2d continuous serving and optical refinement

D2c render run 49699686245 passed: 361 source states, exact zero RGB difference at the dry-to-pour handoff. Actual contact sheet and middle frame reviewed: the jet is overly uniform, the ice has angular facets, and the pool needs more convincing surface activity. D2d adds gradient-derived jet transmission/highlights, modest thickness-dependent ice scattering, and parcel-energy-driven approximate surface ripples. Preserve D1 contrast; do not substitute D1.1 frosted ice.

Encode the 85 dry frames and 360 subsequent physics frames in one 445-frame native 48 fps timeline (9.270833 s); do not duplicate the common boundary or switch decoders mid-scene. The preview uses one fresh serving gesture from the upright rest, then holds the exact final glass plate indefinitely. Reduced-motion mode uses the final still. The coast remains inactive until the correct handoff exists. Chromium and WebKit tests cover desktop video, mobile fallback sheets, reduced motion, language, stable holds and reverse navigation. Workflow only commits generated preview media to this checkpoint branch if all checks pass. Visual approval remains separate from automated checks. No main/gallery changes in this pass.

## D3 final integration

D2d run 49700874934 passed all six browser cases; its initial push was rejected because the documentation commit advanced the branch. Recovery 49710283837 restored the exact verified artifact and the draft was advanced to e6ea53d904eb76dc1da516d5a69045c2e41af140. D3 run 49710517921 passed rendering and navigation. The independent opening audit then caught smaller-viewport texture sampling differences. Corrected run 49711891006 passed with mean absolute RGB error 0.679, 1.067, 1.191, and 1.093 at 1366x768, 390x844, 844x390, and 320x568 respectively. Its opening texture is the viewport-resampled held plate. Run 49711935135 passed Chromium and WebKit after the scroll controller distinguished resize-induced scroll clamping from intentional navigation.

Final integration starts from the actual D2d main revision. Regenerate both coastal fallback films with the corrected shader and exact serving-last.webp; run the four-stop browser gate, independent opening audit, and runtime rotation/cancellation audit on this combined tree. Keep preview assets isolated. Automated passes do not substitute for manual visual approval of motion on a real phone. Only advance the draft after the consolidated run and reviewed assets are present; do not publish the gallery.
