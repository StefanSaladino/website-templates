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

## B24 verification results
Verified completed GitHub Actions runs for the B24 corrective commit c146f5efaad3a85264a372632b6987d340bf2157.
- Interior and integrated review: 10/10 successful jobs, run 47472150592. Integrated job 145523028999 logs: 112 responsive page checks across 14 active pages, Chromium and WebKit at four viewport configurations; 748 local references and 159 internal anchors verified; zero axe WCAG-tagged violations in the scanned states of nine principal pages. Email labels/hrefs, skip focus, no production requests, calculator edge cases and page-level feature regressions passed.
- Current homepage review: successful, run 47472150633, job 145523028678. Logs confirm Chromium 1440/390/320, static fallbacks, WebKit 390 and extended B14 checks passed. Legacy B03 workflow deliberately restricted to historical branch; not represented as a passing current test.
- Integrated screenshot/evidence artifact 15912825025 available from run 47472150592. Automated captures exist; no independent manual visual inspection or physical-device tests performed in this verification. No Lighthouse or production Core Web Vitals measurement. These remain explicit review gates, not failures or claimed passes. No redundant rerun needed for already successful checks on the unchanged code commit.
- B24 automated gate passed. B24a editorial review can proceed, retaining outstanding manual visual/device/performance checks and all B25 launch gates. Production untouched.
