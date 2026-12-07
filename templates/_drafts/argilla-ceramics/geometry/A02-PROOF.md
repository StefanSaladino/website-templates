# A02 — geometry proof (isolated, A01 media gate remains open)
2026-12-06. Stakeholder asked to continue. A01 photo acquisition was retried in the authoring environment; images.pexels.com DNS resolution still fails. No new images or photo derivatives, no rendered photo approval. Proceeding with independent A02 engineering proof, without treating A01 as accepted or altering opening design.

## Implementation
Nine constrained radial anchors; C1 smoothstep interpolation; compact falloff brush; bounded edits; versioned serialized state. Surface of revolution with outer wall, joined rim, interior wall, elevated cavity floor and closed bottom. Seam shares indexed vertices. Radius/wall values are normalized model units: not physical dimensions, manufacturability or clay simulation. At default 64 angular segments and 48 height subdivisions, 6274 vertices / 12544 triangles. Mesh has positive signed volume, consistent edge orientation, Euler characteristic 2, finite unit normals. Radial thickness is an illustrative radial offset, not exact normal thickness; no volume-conserving clay behavior. No actual WebGL renderer or gesture-based sculpting yet.

## Evidence
- PASS: Default mesh closed consistently oriented manifold
- PASS: Positive volume and non-degenerate triangles
- PASS: Finite normalized normals
- PASS: Expected topology
- PASS: Default deterministic
- PASS: Localized change and unchanged distant anchors
- PASS: Actual vertex deformation, not scaling
- PASS: Brush reverses without clipping
- PASS: Bounds on repeated extreme edits
- PASS: Minimum and maximum closed geometry
- PASS: Alternating extreme radii stay closed
- PASS: Radial wall thickness at 97 sampled heights
- PASS: Inner floor above bottom; opening has rim
- PASS: Serialization round trip
- PASS: Invalid state rejected
- PASS: Resolution guards
- PASS: Indexed mesh maximum supported resolution
- PASS: Single control is bounded and immutable
- PASS: Reset baseline unaffected by edited copy
- PASS: Malformed serialized version rejected

Executed the exact pure functions in the authoring JS runtime before commit (20/20 passed). Persistent test script: node templates/_drafts/argilla-ceramics/geometry/profile.test.mjs. Standalone sectional proof: geometry/index.html. Browser, physical-device, photo crop and WebGL tests remain outstanding. A02 is a candidate pending independent workflow/browser review; A03 integration not started. No gallery or production edits.
