# R08 finale evidence contract (preflight only)

Status: source audited; no R08 capture or editorial approval yet. R07 must pass before the finale is appended.
Source: website revision bbac73e7e10850a218949c2a151d26be4ae7ee14.

## Clock contract
- finale.mjs starts the renderer via the real Trespass again button and checks its duration. Muted capture uses performance.now; audible playback uses the Web Audio clock. The live wrapper calls api.draw(t) and resets at the end.
- renderer.mjs exposes ready/failed/duration/draw/dispose. The public draw returns a boolean, not the private telemetry object. Do not invent camera coordinates from that return value.
- stance-pacing-motion.mjs: sourceAt maps playback to source; only source 7.15–9.85 is shortened by 0.50 s. Playback duration 13.78 s.
- three-strike-mechanics.mjs: source events 1.200, 3.590, 5.985 seconds (same playback times, all before retimed span).
- shatter-final-model.mjs: BREAK_TIME is the third event, with deterministic release delays and a 37-vertex aperture. Fragments are generated as one center triangle and six ring triangles per vertex; verify count/area directly by importing module. Do not round or guess the exact releaseEnd.
- grab-refinement-motion.mjs/pull-motion.mjs: contact source 12.94, playback 12.44; caught pose through source 13.18; camera carried by wrist during pull.
- audio-score.mjs: blackout source 13.86, playback 13.36; score duration 13.78.

## Proposed capture
1. Native button activation from the actual final-exit prompt, record live wrapper and reset evidence without bypassing the renderer.
2. Separately open the exact same renderer URL on pinned checkout, wait for ready, call draw at every i/30 with marks and side unchanged. Capture actual pixels; no interpolation. Compare selected corresponding live and deterministic frames, excluding the cancel UI and small sampling error. Use deterministic clip only after visual equivalence review.
3. Import pure source modules in the renderer context to record sourceAt, fractureAt/breachAt, armAt, lensAt, marker list, releaseEnd and projected/model evidence per sampled frame. Label calculated model values separately from observed screenshot measurements.
4. Select visible, distinct post-impact states only after contact-sheet inspection. Do not annotate exact impact instant if the crack has not grown enough to see.
5. Freeze on initial fracture, cumulative second fracture, completed breach, approach and foreground reach. Resume the next original frame after each hold. No annotation at/after contact playback 12.44; preserve grab and pull continuously through blackout.
6. Record reset to start, but keep final video cut to black. Sound pass should use the original source-synthesized finale score if cleared, mapping each playback marker through the editorial holds; do not advance cue clock during holds.

## Gate
Passing source-model checks, complete continuous live run and reset, all three visible impacts, persistent fracture, true opening, approach, foreground reach, unbroken grab and black. Require explicit visual approval of finale chapter before final assembly.
