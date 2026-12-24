# Boomer Automation — Website Template Library

A static gallery of independent website concepts, cinematic product stories and reusable component previews. Each concept has its own design and source; a working preview is not approval for commercial production.

[Open the gallery](https://stefansaladino.github.io/website-templates/) · [Component showroom](components/README.md) · [Engineering documentation](docs/README.md)

## Explore the engineering

| Concept | Focus |
| --- | --- |
| [ARANCIA](templates/arancia/) | Cinematic product transitions and scroll choreography |
| [ATLAS](templates/atlas-terrain/) | WebGL terrain rendering and motion |
| [ÆTHER](templates/aether-audio/) | Photographic product effects |
| [OLTRE](templates/oltre-dolomiti/) | Cinematic chapters and playback |
| [SHIFT](templates/shift-card/) | Scroll-driven product geometry |
| [Component showroom](components/) | Isolated previews, alternate layouts and catalogue contracts |

Gallery registration is maintained in [index.html](index.html); the count is derived from registered cards. Showroom status is recorded separately in its catalogue data.

## Run locally

Use an HTTP server from a complete checkout including media (Python 3 shown):

```sh
python -m http.server 8080
```

Open http://localhost:8080/. Avoid file URLs because modules and asset requests require HTTP. For showroom development see [its README](components/README.md).

## Repository map

| Path | Responsibility |
| --- | --- |
| [index.html](index.html), [script.js](script.js), [styles.css](styles.css) | Gallery registration and filtering |
| [templates/](templates/) | Independent concepts and source assets |
| [templates/_drafts/](templates/_drafts/) | Unapproved experiments and review candidates |
| [previews/](previews/) | Separate review routes |
| [components/](components/) | Vite showroom, configuration journey and quality checks |
| [docs/](docs/) | Contracts and dated review evidence |

## Validation and release

The component package owns repository-wide source checks and browser smoke tests. See [validation](components/README.md#validation). Verify narrow layouts, keyboard access, reduced motion, asset integrity and rights before promotion.

GitHub Pages serves the static gallery through a repository-relative project path. Demo controls do not imply a real booking, sale or backend. Review candidates and published routes remain separate.

[Design contract](UI-DESIGN-RULES.md) · [Mobile QA](MOBILE-QA.md) · [Roadmap](PROJECT-ROADMAP.md) · [Contributing](CONTRIBUTING.md)
