# ARGILLA — ceramics studio
NG01 / A01 — creative and engineering foundation, 2026-12-06
Status: approved concept; planning initiated. No runtime, media acquisition, screenshots, tests, deployment or registration yet. Working name subject to commercial clearance.

## Creative premise
A ceramics studio website that lets visitors shape a vessel on a digital potter's wheel, understand the craft through real photography, and carry their design into a commission inquiry. The interaction is the actual act of making, not a rotating product showcase.

Art direction proposal: daylight workshop, warm chalk and wet-clay tones with an oxidized-green glaze accent; tactile editorial photography, large human typography, generous but deliberate space. Avoid the dark suspended-object studio, repetitive panel UI, generic luxury beige aesthetic and fragmented object effects already common in the library. A01 must compare at least two photographic opening compositions, one of which is mobile-specific. No generated imagery, no fabricated ceramic product photographs. Source authentic same-process imagery where available; credit all media and do not claim fictional studio authorship. Code-rendered vessel is an explicitly illustrative interactive design model, not a stock photograph, real finished piece or physical clay simulation.

## Visitor journey (proposed)
- Arrival: real close-up workshop photograph/film, centered or asymmetric editorial typography and one primary commission CTA.
- Material: real hands/clay detail; explain why the vessel begins as a centered mass.
- Wheel: transition into an original live model of a rotating vessel on a wheel. Drag/press along the side to alter its profile; rotation is optional, not the main effect. Show an intelligible rim, foot, interior and wall thickness. Provide a simple keyboard and touch equivalent to radial adjustments and a reset. No required scroll capture or gesture conflict.
- Finish: retain the visitor's exact shape while comparing restrained matte/gloss glaze previews, with actual studio reference photography separately identified. Explain drying, firing and finishing without pretending to simulate a kiln.
- Commission: retain shape parameters and glaze choice in a local preview brief, with a plain-language explanation that a ceramicist will review feasibility. Demo only, no claim of submission, payment, booking or actual custom manufacture. One dominant CTA: Commission a piece.

## Technical approach (to validate before implementation)
Use a bounded parametric radial profile sampled along height, lathed into an original indexed mesh with continuous normals and interior/exterior wall surfaces. Editable control points drive real vertex positions, not just image scaling; localized smooth falloff, bounded radius, thickness, base/rim and height preserve a plausible silhouette and prevent negative radii/self-intersection. A normalized vertical coordinate keeps pointer and keyboard edits deterministic across resizing. Consider a native WebGL implementation using existing proven primitives without changing shared production code; evaluate whether a bundled library is genuinely justified. Keep geometry/state pure and unit-testable. Optional turntable motion uses elapsed time and pauses offscreen/hidden; stop animation at idle when rotation is disabled. Glaze variations change actual material parameters without changing geometry or misrepresenting real samples. Model is illustrative, not manufacturing validation.

Mobile: touch-native layout with explicit editing mode or dedicated controls so vertical page scrolling remains natural. No pinning that traps the user. Independent portrait camera framing; keyboard accessible labelled radial controls, accessible reset and glaze selection; reduced-motion default stationary model, no-GPU profile SVG or static alternatives, no-JS craft story and inquiry information. Preserve focus and meaningful status announcements without flooding live regions. Never require autoplay sound or a forced loader.

## Milestones
- [ ] A01 Creative foundation: audit WOBBLEWORKS, MATTER, FOLD, FULCRUM, VANTA and craft/product templates; source and inspect genuine pottery reference media; document license, attribution and exact source bytes where used. Establish photo-led desktop and portrait storyboard, distinguish live wheel from existing product viewers, obtain creative review. Current step: roadmap created.
- [ ] A02 Geometry proof: isolated deterministic radial profile engine; validate vertex topology, normals, radius/thickness, base/rim, bounded edits, reset and serialization. Static labelled SVG/profile proof before elaborate rendering.
- [ ] A03 Interactive wheel: accessible live renderer with direct shaping, touch/keyboard equivalent, optional spin, reset, context-loss fallback; stable edit state through resize, pause and reversible changes.
- [ ] A04 Photographic journey: integrate verified craft images and continuous transitions with native scroll; distinct mobile scene composition; no synthetic product photographs, no arbitrary rotating object sections.
- [ ] A05 Glaze and commission: finish preview retains mesh and shape; local-only brief, clear demo boundaries, meaningful conversion. No fake submitted state.
- [ ] A06 QA/creative refinement: unit tests and exact-revision browser evidence at 320/390/768/1440 and landscape; actual screenshot inspection, input/reversal, keyboard/touch, reduced motion, no-JS/no-WebGL, context recovery, missing images, performance and focus/contrast. Report native-device and license gaps separately. Require stakeholder visual approval.
- [ ] A07 Gallery-only registration: only after explicit approval, permanent route and genuine opening capture, legacy route preservation, catalogue checks and full showroom build. Configurator/shared component integration separate. No automatic main merge.

## Non-negotiables
Existing templates, galleries, configurator, production deployments and shared components remain unchanged during A01. Implementation planned in templates/_drafts/argilla-ceramics/ on an isolated branch. No external generated images, no invented physical claims, no repetitive two-word marketing sentences, no decorative arrows. Follow project UI design rules and collection roadmap. A01 planning is not completed creative approval.
