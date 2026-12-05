# B24 — integrated audit, December 4, 2026

## Confirmed baseline
- B23b commit ddaf24c25d00b7ef65ae9560aaf4badaae3fd1ea: nine of nine interior/navigation jobs passed (run 47464471243). Privacy/Contact baseline also passed (47463344411).
- Homepage run 47464471308 failed because smoke-editorial.mjs still asserted live Contact/About/Process URLs; actual Contact href was correctly local. B03 run 47464471256 failed waiting for obsolete #replay after index alias was introduced. Corrected current assertions; restricted archived B03 workflow to legacy branch. Existing current lion/animation and reduced-motion tests retained.
- Source inspection of 14 active pages: no duplicate IDs or broken internal hash targets found. No production navigation requests in passing navigation suite.
- Email: 11 visible addresses replaced with Email us links (63cc95084265c3578f6ed10efbdb2e3e07131f30), entity encoded address in href, native mailto behavior/no-JS access, styled Contact/Privacy links as buttons. This does not prevent all scraping; email address remains decodable by clients.
- Added keyboard-visible skip link on supporting pages, fixed signed currency formatting and defensive invalid/blank input handling, hardened stale advertising-plan match against channel and target, synchronized advertising service selection on explicit channel change.
- Added integrated structural/link/asset/no-production/email/skip-link checks, desktop and mobile screenshots, axe WCAG-tagged scan with findings reported separately. No claim of complete WCAG compliance. Existing tests preserved.

## Outstanding
- New B24 suite and corrected homepage suite results; review all axe findings, address genuine defects; inspect screenshots and validate on real iOS/Android. Automated screenshots do not equal manual visual inspection.
- No measured Lighthouse/Core Web Vitals or real-device network/performance verification yet. Validate against actual deploy and optimize where needed.
- B24a editorial audit remains mandatory.
- B25 production gate: confirm Google management rates, publication content, privacy/retention and provider controls, consent gating, Netlify form detection/real delivery and error/success behavior, canonical redirects, sitemap, indexing and tracking. Production untouched.
