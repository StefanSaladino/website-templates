# Boomer Automation — Website Template Library

A static gallery of website concepts, cinematic product stories and reusable component previews. Each concept has its own fictional brand, its own visual direction and a dedicated mobile layout, and its motion respects reduced-motion settings. The gallery itself carries the Boomer Automation name and lion mark.

[Open the gallery](https://stefansaladino.github.io/website-templates/) · [Component showroom](components/README.md) · [Engineering documentation](docs/README.md)

## What's inside

- **The gallery:** 40 concepts registered in [index.html](index.html) at the time of writing, from quiet SaaS and law-firm sites to restaurant, real-estate and storefront pages. Three featured picks lead, and the rest sit in a filterable library. Counts are calculated from the registered cards.
- **Cinematic concepts:** scroll-driven product stories built around a single transformation, such as a blood orange becoming a can or headphones breaking into particles.
- **Component showroom:** a Vite catalogue of isolated previews, alternate mobile layouts and a configuration journey, with its own checks. See [its README](components/README.md).

## Explore the engineering

| Concept | Focus |
| --- | --- |
| [ARANCIA](templates/arancia/) | Cinematic product transitions and scroll choreography |
| [ATLAS](templates/atlas-terrain/) | WebGL terrain rendering and motion |
| [ÆTHER](templates/aether-audio/) | Photographic product effects |
| [OLTRE](templates/oltre-dolomiti/) | Cinematic chapters and playback |
| [SHIFT](templates/shift-card/) | Scroll-driven product geometry |
| [Component showroom](components/) | Isolated previews, alternate layouts and catalogue contracts |

## How it's built

HTML · CSS · JavaScript · WebGL · Vite (showroom) · Node.js check scripts · Playwright (browser smoke tests) · GitHub Actions · GitHub Pages

- **Independent concepts.** Every concept keeps its own source, styles, scripts and assets in its folder under [templates/](templates/), so one design can't break another. Unapproved experiments stay in [templates/_drafts/](templates/_drafts/).
- **Mobile as its own design.** Narrow screens, down to 320 px, get their own composition rather than a squeezed desktop layout. See [Mobile QA](MOBILE-QA.md).
- **Motion only where it serves the concept.** Some concepts are deliberately static, and every concept removes movement for visitors who prefer reduced motion.
- **A written design contract.** [UI-DESIGN-RULES.md](UI-DESIGN-RULES.md) sets the rules every concept follows, to avoid repetitive layouts and decoration without purpose.

## Testing and quality

- The showroom's `npm run check` verifies the gallery registry, paths, preview contracts, template scripts, accessibility, media and media provenance. `npm run check:browser` runs Playwright smoke tests. See [validation](components/README.md#validation).
- GitHub Actions runs these checks when the showroom, gallery or templates change.
- Before a concept is promoted, it's checked at narrow widths, with the keyboard, with reduced motion, and for asset integrity and media rights.

## Project status

These are design concepts for review. None is an operating business, and a working preview isn't approval for commercial production. Demo forms are front-end examples only, since GitHub Pages has no backend. Some concepts load photography from Unsplash or Pexels, which needs replacing with licensed local media before any concept is sold.

## Run it locally

Serve the repository over HTTP from a complete checkout, including media (Python 3 shown):

```sh
python -m http.server 8080
```

Open http://localhost:8080/. File URLs won't work because modules and asset requests need HTTP. For showroom development, see [its README](components/README.md).

## Repository map

| Path | Responsibility |
| --- | --- |
| [index.html](index.html), [script.js](script.js), [styles.css](styles.css) | Gallery registration and filtering |
| [templates/](templates/) | Independent concepts and source assets |
| [templates/_drafts/](templates/_drafts/) | Unapproved experiments and review candidates |
| [previews/](previews/) | Separate review routes |
| [components/](components/) | Vite showroom, configuration journey and quality checks |
| [docs/](docs/) | Contracts and dated review evidence |

GitHub Pages serves the gallery from the repository root through repository-relative paths. Review candidates and published routes stay separate.

[Design contract](UI-DESIGN-RULES.md) · [Mobile QA](MOBILE-QA.md) · [Roadmap](PROJECT-ROADMAP.md) · [Contributing](CONTRIBUTING.md)
