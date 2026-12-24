# Component showroom

An isolated catalogue, review interface and configuration journey. Preview implementation, functional QA, rights clearance and product approval are distinct states.

## Development

From `components/`, use Node.js 22 (the showroom workflow version). This package has no committed lockfile; use npm install, not npm ci.

```sh
npm install
npm run dev
```

Vite is scoped to this directory. The build emits `../dist/components/`, and postbuild prepares full-template routes. Serve source from the repository root or built output from `dist/`; use HTTP rather than file URLs.

## Catalogue contract

| Source | Responsibility |
| --- | --- |
| [categories](data/categories.json) | Stable category prefixes and definitions |
| [components](data/components.json) | IDs, preview routes and status |
| [mobile treatments](data/mobile-treatments.json) | Independent mobile alternatives and parent references |
| [builder templates](data/builder-templates.json) | Configurator entries |
| [stock manifest](data/stock-manifest.json) | Media source and licensing records |
| [previews](previews/) | Isolated runnable specimens |

The current manifests contain 159 core entries and 44 mobile alternatives marked in review; the manifests, not this snapshot, govern current state.

The default catalogue displays working entries with a route and status `in-review`, `approved` or `live`. Planning mode (`?planning=1`) includes unimplemented entries. Status labels distinguish readiness from availability. Review pages (for example `review.html?id=NAV-03`) support desktop/tablet/phone comparisons and compatible alternate layouts. Integrated motion examples link to the corresponding full template.

## Isolation and media

Use stable-ID folders and local styles/scripts; do not affect other previews globally. Demo forms disclose limitations, and motion preserves reduced-motion and keyboard behavior.

Register source, creator, license and consent/trademark issues before use. Acquire only authorized files, then optimize with `npm run optimize:stock -- STOCK-001 /path/to/approved-photo.jpg`. Preserve provenance and render actual thumbnails; loading media does not establish release rights.

## Validation

From `components/`:

```sh
npm run check
npm run build
npm run check:browser
```

Source gates verify registry, paths, preview contracts, media and accessibility. Builds also verify output. Browser checks require the supported Playwright environment. Review [release checklist](../docs/COMPONENT-RELEASE-CHECKLIST.md), [manual acceptance](../docs/SHOWROOM-MANUAL-RELEASE-ACCEPTANCE.md), and [release readiness](../docs/COMPONENT-SHOWROOM-RELEASE-READINESS.md). Do not infer browser execution or rights clearance from source parsing.

[Roadmap](../docs/COMPONENT-SHOWROOM-ROADMAP.md) · [Preview contract](../docs/COMPONENT-PREVIEW-CONTRACT.md) · [Documentation](../docs/README.md)
