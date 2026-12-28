# B26 — visual hierarchy, pace and polish

Scope: the unlisted Boomer Automation editorial preview, not the production website or public template catalog.

## Findings from B25a
- Desktop (1363 x 936): homepage height was 10,317 px; the services heading sat about 7,121 px from the document top. Five mandatory scroll-linked project changes and another bridge prolonged the journey. Hero was approximately 144 px type.
- Service, Process, About, Resources and Contact commonly used large display sizes (64–88 px), duplicated introductions and large vertical intervals. No single scale made sense for long utility/reference pages.
- Process and Portfolio concentrated too much content behind pinned sections, creating accidental reading friction on shorter or mobile screens.
- Service detail hero images were not reliably connected to the subject matter. For this interim design pass, use clearly labeled illustrative journey/visibility/lead-capture compositions; retain the actual Longonot capture for website design. Final photography and brand imagery remain a separate creative approval.
- Keep the authentic portfolio captures, original lion, graphite/brass palette, documentary photographs and warm-paper editorial contrast. No invented client metrics, business portraits or case studies.

## Implemented
- The homepage retains the lion opening and interactive light; selected work is a user-controlled, keyboard-operable gallery that switches artwork without moving the page. Identical website destinations remain on image and caption links. All five pieces remain visible without JavaScript.
- Services come immediately after the shorter selected-work gallery; scannable two-column services, local-business positioning, compact process section and contact form.
- More proportionate heading hierarchy, compact service detail layouts with practical method and related-service navigation, alternating graphite/paper process layout, static readable documentary, direct portfolio selection with existing event-triggered frame opening.
- Resources promotes the calculator ahead of publications. Calculator math, single-channel input design, guide copy, existing metadata and submission safeguards are retained. Contact remains a non-sending preview.
- Sticky header background is opaque; no text can show through navigation when scrolling. Native scrolling and reduced-motion preferences remain supported.
- New smoke-b26-visual.mjs covers 18 pages, desktop/tablet/mobile layouts, heading overflow, navigation/playability invariants and no-JS fallback.

## Verification
Node syntax and calculator checks, local asset reference scan and exact tree comparison are performed separately before publication. Local Chromium binary is absent in this environment, so local Playwright execution is not claimed. Post-publication visual review and build checks are separately required. Earlier B25-era smoke tests depend on superseded pinned gallery/workshop structure; a passing B26-specific check is not a replacement for a production regression run.
