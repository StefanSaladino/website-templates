# Continuous serving ritual — checkpoint log

The controlling reference remains [the animation guide](../../../docs/ARANCIA-ANIMATION-GUIDE.md). The gallery is not a deployment target for this branch.

| Checkpoint | Status |
| --- | --- |
| D0 gesture and timing proxy | Superseded by D1 in the unlisted preview |
| D1 dedicated dry lift | Render, opening-plate comparison, Chromium and WebKit passed; promoted to draft |
| D1.1 optical refinement | Rendering and continuity checks passed; browser validation and visual review pending when recorded |
| D2a exact emitter and first-contact registration | Source and independent read-only CI workflow committed; numerical result pending |
| D2b coupled fluid/ice dynamics | Not started |
| D2c integrated pour and filled-glass rest | Not started |
| D3 glass-to-coast continuity | Not started |

D1.1 and D2a work in separate branches so a new simulation check does not cancel the optical render. D2a must not replace the preview media.

## D2a verification

The old five-piece rounded-box simulation cannot be blindly attached to D1's six photo-calibrated ice hulls. Compile the existing dry renderer and export its exact final nozzle with `dry --registration <texture-directory>`. The register-pour.py diagnostic uses that projected mouth, the shared calibrated ice geometry, a finite aperture and a fixed gravity integration step of 1/960 s. It searches a bounded set of launch velocities, freezes one, then measures collision outcomes for the first 0.35 seconds of emission. It is not a runoff, fill or buoyancy simulation. The diagnostic's accounted volume is terminal volume at first contact, not liquid collected inside the glass.

Before D2b, inspect first-contact position, rim misses and the projection residual. Retain the D1.1 optical review and reconcile its generated media before combining branches. For D2b, keep the same six initial poses and glass dimensions, solve rigid motion and runoff without an initial snap, track conserved volume and sample transforms at 48 fps. No new pour should start automatically after the upright rest.
