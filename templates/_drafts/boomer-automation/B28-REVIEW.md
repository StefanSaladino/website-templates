# B28 — optical refinement and motion polish

Scope: the eighteen active draft pages only; production, routes, pricing, calculation
assumptions, images, brand direction and B27a signature choreography are unchanged.
B29 imagery and B30 editorial/copy work remain separate.

Review findings and changes:
- A higher-specificity cinema rule still allowed scrolling content through the sticky
  header. Keep it opaque in every scroll state and preserve the gold separator.
- Compact the four service cards, allow capability labels to wrap naturally, align
  the next actions, and make the entire card one keyboard-accessible link.
- Reduce unnecessary dead space around the process teaser/service detail openings.
- Reserve the measured secondary-navigation heights for Process and About anchors;
  release secondary sticky position on short landscape viewports.
- Re-enable the existing About photo convergence with a shorter, bounded stage;
  retain readable static fallback on reduced-motion and short viewports.
- Keep the original lion pieces, reversible shutter and service rail. Batch SVG
  assembly and speed up long-distance scroll catch-up without speeding up the
  normal local transformation. Smooth the portfolio's existing perspective approach
  with frame-time-aware easing and retain the project-frame transfer.
- Separate planner inputs from output as complementary surfaces. Provide mobile
  jump links, readable numeric output, and compact publication covers on narrow
  phones. Reading-page display type is smaller.
- No new photography or unsupported claims.

Verification: baseline desktop visual inspection of all 18 active pages; syntax
checks on edited JavaScript, noindex/duplicate-ID/local-link validation (1,194 local
references against the full Git tree), calculator regression across 45 industries
and both channels, and whitespace checks passed locally. The B28 browser regression
updates the old homepage/section assumptions and checks the active route set at
multiple desktop, tablet, phone and landscape viewports in Chromium and WebKit.
Browser results and rendered evidence are separate from these static checks; do
not infer a complete production-release audit from publication of the draft.

## B28a — follow-up to first browser run

The first integrated browser run checked 216 route/viewport combinations (205 passed,
11 failed). Every failure was the reduced-motion homepage headline's tight line box,
not a missing page or an interior heading. Live inspection reproduced 248px scroll
height in a 240px line box. Give the natural-flow title full glyph clearance while
preserving the original cinematic geometry. Also center the About convergence kicker,
prevent an anchor from shifting the sticky stage past the viewport, and contain the
two real website screenshots so their internal lettering is not cropped. The About
regression now verifies that the sticky nav releases before the actual following
section rather than requiring it to cross the fixed header despite deliberate
scroll-padding. Portfolio, contact and privacy review jobs passed in B28; several
legacy scripts still target the previously superseded comparison, five-step process,
old offers, or prior benchmark values. A passing integrated audit is not a claim
that every legacy script passed.

## B28b — final static composition

B28a integrated review (run 52387977846, integrated job 162045000158) passed all
216 route/viewport checks in Chromium and WebKit; sampled automated axe checks
reported zero violations. Portfolio, About, Contact and Privacy jobs also passed.
Rendered mobile screenshots were reviewed. The desktop reduced-motion screenshot
showed the oversized decorative lion behind the CTA, so reduce only that static
desktop emblem to keep the offer separate. No normal-motion size or timing changes.
The current suite does not establish physical-device performance or production
release readiness, and the superseded legacy tests are not all green.
