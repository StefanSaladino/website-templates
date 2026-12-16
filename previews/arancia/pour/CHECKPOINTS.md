# Continuous serving ritual — checkpoint log

The controlling reference remains [the animation guide](../../../docs/ARANCIA-ANIMATION-GUIDE.md). The gallery is not a deployment target for this branch.

| Checkpoint | Status |
| --- | --- |
| D0 gesture and timing proxy | Superseded by D1 in the unlisted preview |
| D1 dedicated dry lift | Render, opening-plate comparison, Chromium and WebKit passed; promoted to draft |
| D1.1 optical refinement | Rendering, continuity and browser checks passed; held back because the ice became too frosted and flat |
| D2a exact emitter and first-contact registration | Passed: 100% ice contact; 0% rim misses; 52 ms first impact; 10.993 mL accounted |
| D2b coupled fluid/ice dynamics | Implemented; full 7.5-second simulation gate pending |
| D2c integrated pour and filled-glass rest | Not started |
| D3 glass-to-coast continuity | Not started |

D1.1 and D2a work in separate branches so a new simulation check does not cancel the optical render. D2a must not replace the preview media.

## D2a verification

The old five-piece rounded-box simulation cannot be blindly attached to D1's six photo-calibrated ice hulls. Compile the existing dry renderer and export its exact final nozzle with `dry --registration <texture-directory>`. The register-pour.py diagnostic uses that projected mouth, the shared calibrated ice geometry, a finite aperture and a fixed gravity integration step of 1/960 s. It searches a bounded set of launch velocities, freezes one, then measures collision outcomes for the first 0.35 seconds of emission. It is not a runoff, fill or buoyancy simulation. The diagnostic's accounted volume is terminal volume at first contact, not liquid collected inside the glass.

Before D2b, inspect first-contact position, rim misses and the projection residual. Retain the D1.1 optical review and reconcile its generated media before combining branches. For D2b, keep the same six initial poses and glass dimensions, solve rigid motion and runoff without an initial snap, track conserved volume and sample transforms at 48 fps. No new pour should start automatically after the upright rest.

## D2b verification

The new coupled-pour.py diagnostic uses the registered nozzle and all six calibrated convex hulls, with MuJoCo rigid-body contact, fixed 960 Hz integration, conservative parcel mass tracking, collision impulse transfer, wet-film drainage approximation, displaced-volume waterline and buoyancy. Export 361 states at 48 fps for the 7.5-second test. The initial pose is the exact dry pose; rigid-body motion begins on impact. The full run must account for ~200 mL and pass retention, spill, wall excursion and nonzero ice motion checks. This is not a final free-surface solver or approved imagery. No preview media may be replaced from this read-only workflow.
