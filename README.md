<!-- AGENT: Project README — overview, setup, build, and deployment for the enterprise Bootstrap 5 theme. -->

# Enterprise Bootstrap Theme

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Built with Bootstrap 5](https://img.shields.io/badge/Bootstrap-5.3-purple.svg)
![Components](https://img.shields.io/badge/Components-106-green.svg)
![Tests](https://img.shields.io/badge/Tests-3355-brightgreen.svg)
![CI](https://img.shields.io/badge/CI-GitHub%20Actions-orange.svg)

A compact, professional Bootstrap 5 theme with 106 vanilla TypeScript components, optimized for enterprise SaaS applications. Reduces default Bootstrap spacing, sizes, and rounded corners to save screen real estate while maintaining WCAG AA accessibility standards.

**CDN:** `https://theme.priyavijai-kalyan2007.workers.dev/`

**Docs:** [`https://theme.priyavijai-kalyan2007.workers.dev/docs/`](https://theme.priyavijai-kalyan2007.workers.dev/docs/)

**Demo:** [`https://theme.priyavijai-kalyan2007.workers.dev/docs/demo`](https://theme.priyavijai-kalyan2007.workers.dev/docs/demo)

> **Integrating this into an application?**
> [docs/CDN_INTEGRATION_GUIDE.md](docs/CDN_INTEGRATION_GUIDE.md) is the entry
> point — loading the theme, pinning vendored dependencies with SRI, and
> handling a failed load safely.

## Features

- **Compact Design**: 14px base font with reduced padding (15-20% smaller) to maximize screen real estate
- **Square Design**: Zero border radius on all components for a sharp, professional appearance
- **Inter + JetBrains Mono**: Google Fonts loaded for clean body text and clear monospace code
- **Enterprise Color Palette**: Professional blues, grays, blacks, reds, and greens instead of default bright colors
- **Accessibility First**: WCAG AA compliant with proper contrast ratios, focus states, and legible typography
- **106 JavaScript Components**: Pickers, editors, layout containers, data grids, diagram engine, and more
- **Dark Mode**: Full dark mode support via `data-bs-theme="dark"` attribute
- **3,355 Unit Tests**: Comprehensive Vitest test suite across 110 test files
- **4 Studio Apps**: Visual design tools for ribbons, layouts, shapes, and live component prototyping

## Quick Start

### Installation

```bash
npm install
```

### Build

```bash
npm run build
```

This will:
1. Compile SCSS to CSS with autoprefixer
2. Bundle and compile TypeScript components
3. Wrap compiled JS in IIFEs for browser use
4. Minify CSS and JS
5. Copy Bootstrap JS and icons to dist/
6. Generate documentation and demo files

### Development Mode

```bash
npm run dev
```

### Run Tests

```bash
npm run test:unit          # Run all tests
npm run test:unit:coverage # Run with coverage report
```

### View Demo

Open `demo/index.html` in your browser, or visit the [live demo](https://theme.priyavijai-kalyan2007.workers.dev/docs/demo/).

## Project Structure

```
.
├── src/scss/                    # Theme SCSS source
│   ├── _variables.scss          # Custom variable overrides
│   ├── _dark-mode.scss          # Dark mode token overrides
│   └── custom.scss              # Main theme file (imports Bootstrap + overrides)
├── components/                  # 106 TypeScript components
│   ├── <name>/
│   │   ├── <name>.ts            # Component source (vanilla TS, IIFE-wrapped)
│   │   ├── <name>.scss          # Component styles
│   │   ├── <name>.test.ts       # Vitest unit tests
│   │   └── README.md            # Component API documentation
│   └── ...
├── demo/                        # Demo pages
│   ├── index.html               # Component gallery
│   └── components/              # Standalone demo per component
├── docs/                        # Documentation (copied to dist/docs/ on build)
│   ├── COMPONENT_REFERENCE.md   # Full API docs for all components
│   ├── AGENT_QUICK_REF.md       # Machine-parseable reference for agents
│   ├── DESIGN_TOKENS.md         # All SCSS variables and resolved values
│   └── CUSTOM_CLASSES.md        # All custom CSS classes
├── icon-packs/                  # Icon packs served at /icons/<pack>/ (see docs/ICON_PACKS.md)
├── agentknowledge/              # Structured knowledge base (YAML/JSONL)
├── specs/                       # PRD and plan files for components
├── dist/                        # Build output (generated, gitignored)
├── scripts/                     # Build, bundle, and deploy scripts
│
│   # Agent instruction files (repo root)
├── CLAUDE.md                    # Primary agent instructions (entrypoint)
├── AGENTS.md                    # Agent workflow, conventions, checklists
├── ADDITIONAL_INSTRUCTIONS.md   # Supplementary agent directives
├── GEMINI.md                    # Gemini-specific agent instructions
├── CODING_STYLE.md              # Code style rules (Allman, 30-line max, etc.)
├── COMMENTING.md                # JSDoc and comment standards
├── MARKERS.md                   # Semantic marker format for file headers
├── TESTING.md                   # Test strategy and patterns
├── TEST_PLAN.md                 # Test plan and coverage targets
├── LOGGING.md                   # Console logging conventions
├── DARKMODE.md                  # Dark mode implementation guide
├── KEYBOARD.md                  # Keyboard interaction standards
├── LITERATE_ERRORS.md           # Error dialog content guidelines
├── UX_UI_GUIDELINES.md          # UX/UI design principles
├── LANGUAGE.md                  # Terminology and naming conventions
├── FRONTEND.md                  # Frontend architecture patterns
├── CONVERSATION.md              # Conversation component design notes
├── DOCUMENTATION.md             # Documentation standards
├── KNOWLEDGE_ARCHITECTURE.md    # Knowledge base structure guide
├── COPYRIGHT_HEADER.md          # SPDX copyright header template
├── COPYRIGHT_INFO.md            # Copyright and licensing details
├── RIBBON_SETUP_GUIDE.md        # Ribbon toolbar setup guide
│
│   # Project indexes and references
├── COMPONENT_INDEX.md           # Categorised component index
├── MASTER_COMPONENT_LIST.md     # Full 162-component roadmap
├── MASTER_COMPONENT_INDEX.md    # Alphabetical component lookup
├── COMPONENTS.md                # Component architecture overview
├── USAGE.md                     # CDN integration guide for consumers
├── QUICK_START.md               # Beginner-friendly setup guide
├── NOTICE.md                    # Third-party icon attribution
├── SECURITY.md                  # Vulnerability disclosure policy
├── CONTRIBUTING.md              # Contribution guidelines
├── CODE_OF_CONDUCT.md           # Community code of conduct
├── DISCLAIMER.md                # Independent project disclaimer
├── CHANGELOG.md                 # Release history
├── CODEBASE_FIXES.md            # Record of codebase-wide fixes
├── DEPRECATION_WARNINGS_FIXED.md # Resolved SCSS deprecation warnings
├── FONT_UPDATE_SUMMARY.md       # Inter font migration summary
└── ULTRA_COMPACT_THEME_CHANGES.md # Theme compactness design rationale
```

## Components

The theme includes 106 production-ready vanilla TypeScript components across 15 categories. Each component:

- Uses factory functions (e.g., `createDatePicker()`) exposed on `window`
- Has its own CSS and JS files loadable via `<link>` and `<script>` tags
- Requires no bundler — works directly in the browser
- Includes full API documentation in its README.md

### Component Categories

| Category | Components |
|----------|-----------|
| **Date, Time & Pickers** | AnglePicker, ColorPicker, ColumnsPicker, CronPicker, DatePicker, DurationPicker, FontDropdown, GradientPicker, LineEndingPicker, LineShapePicker, LineTypePicker, LineWidthPicker, MarginsPicker, OrientationPicker, PeriodPicker, SizesPicker, SpacingPicker, SprintPicker, SymbolPicker, TimePicker, TimezonePicker, ToolColorPicker |
| **Inputs & Selection** | EditableComboBox, MultiSelectCombo, PeoplePicker, SearchBox, ContextMenu |
| **Content & Editing** | CodeEditor, CommentOverlay, FileUpload, MarkdownEditor, RichTextInput, SmartTextInput |
| **Data Display** | DataGrid, PropertyInspector, TreeGrid |
| **Layout Containers** | DockLayout, LayerLayout, SplitLayout, StackLayout, TabbedPanel, CardLayout, FlowLayout, GridLayout, ScrollLayout, OverlayLayout, AccordionLayout |
| **Dialogs & Feedback** | ConfirmDialog, ErrorDialog, FormDialog, ProgressModal, Toast |
| **Bars & Navigation** | InlineToolbar, Ribbon, RibbonBuilder, Sidebar, StatusBar, Toolbar |
| **Data Visualization** | GraphCanvas, GraphLegend, GraphMinimap, GraphToolbar, DiagramEngine, SpineMap |
| **AI & ML** | Conversation, PromptTemplateManager, ReasoningAccordion |
| **Governance** | AuditLogViewer, PermissionMatrix |

Full categorised list: [`COMPONENT_INDEX.md`](COMPONENT_INDEX.md) | [CDN](https://theme.priyavijai-kalyan2007.workers.dev/docs/COMPONENT_INDEX.md)

## Studio Apps

Four standalone design tools are included, accessible from the [demo index](https://theme.priyavijai-kalyan2007.workers.dev/demo/index.html):

| Studio | Purpose | URL |
|--------|---------|-----|
| **Ribbon Studio** | Visual ribbon toolbar designer with live preview | `demo/studio/ribbon-studio.html` |
| **Layout Studio** | Wireframe page layouts with DiagramEngine (Balsamiq-style) | `demo/studio/layout-studio.html` |
| **Shape Studio** | Custom vector shapes with Pen, Brush, and Draw tools | `demo/studio/shape-studio.html` |
| **Component Studio** | Live component playground — place, configure, and screenshot real components | `demo/studio/component-studio.html` |

> **Note:** All studio data is stored in the browser's `localStorage`. Clearing browser data will delete saved projects. Export your work as JSON files for backup.

Each studio uses the component library's own Sidebar and Toolbar components for its UI, dogfooding the library.

## AI Agents: A2UI Support

AI agents can render and drive these components directly. The library publishes
an [A2UI](https://github.com/a2ui-project/a2ui) catalog and an adapter, so any
host running Google's A2UI renderer (Lit or React) can let an agent show a
sticky note, a chat dock, a picker and more, with the user's edits and events
flowing back to the agent. Every component in the catalog is checked by the
build to work this way, and new components join as they are classified.

| What | Where |
|---|---|
| A2UI catalog (its URL is its `catalogId`) | `https://static.outcrop.us/a2ui/catalog/v1.json` |
| The catalog for agent prompts, about half the tokens | `https://static.outcrop.us/a2ui/catalog/v1.agent.json` |
| Adapter (ESM) | `https://static.outcrop.us/a2ui/adapter/v1.js` |
| Host guide | [`docs/A2UI_INTEGRATION_GUIDE.md`](docs/A2UI_INTEGRATION_GUIDE.md) |
| Rules for contributors | [`A2UI.md`](A2UI.md) |
| Live playground (bring your own key) | <https://static.outcrop.us/demo/a2ui/> |
| Run it locally, check agent output | [`docs/A2UI_PLAYGROUND.md`](docs/A2UI_PLAYGROUND.md) (`npm run demo:a2ui`, `npm run check:a2ui`) |

Here, an agent triages tonight's incidents in the playground. The agent's A2UI messages are on the left and the surface it builds is in the middle:
1. You pick a service and a severity in a FormDialog.
2. The agent answers with an error chart and an incident grid.
3. You start a restart, and the agent reports progress in a ProgressModal.
4. You cancel, and that reaches the agent as an action.

Every click is real, and the scenario replays as a CI test (`npm run test:e2e:a2ui`).

![Scripted: an agent triages incidents with FormDialog, ChartPanel, DataGrid and ProgressModal](docs/media/a2ui/incident-triage.gif)

*Scripted: the agent's side was written by hand, not recorded from a live model session.*

**The in-depth demo (80 seconds):** an agent runs an incident war room with about 20 components. It builds a live dashboard, then fills a timeline, logs and its reasoning for the incident you pick. It answers your search for an owner, rolls back the release you choose while the dashboard recovers, and drafts a postmortem that you share.

[![Scripted: an agent runs an incident war room in four acts. Click to play the video.](docs/media/a2ui/war-room.png)](https://static.outcrop.us/demo/media/a2ui/war-room.mp4)

▶ [Watch the war-room video (MP4, 2.3 MB)](https://static.outcrop.us/demo/media/a2ui/war-room.mp4). *Scripted, like the one above.*

**[Try the live playground](https://static.outcrop.us/demo/a2ui/)**: step through these scenarios, paste your own A2UI messages, or bring your own Claude or OpenAI key and watch an agent build UI. Your key goes only from your browser to the provider. You can also run it locally with `npm run demo:a2ui`.

The catalog has 107 components. The other 14, such as toasts and the command palette, are page-level, and each has its reason recorded in `scripts/agentui/no-manifest.mjs`.

## AI Agents: MCP Apps Support

MCP Apps hosts, such as Claude, ChatGPT and VS Code, can show these components inside a conversation. An MCP server in any language returns A2UI messages from a tool and links the tool to our view; it writes no HTML or JavaScript. The view takes the host's theme, and each action goes to a server tool or to the model, as the server chooses.

| What | Where |
|---|---|
| The view (a server returns these bytes as its `ui://` resource) | `https://static.outcrop.us/mcp/renderer.html` and `renderer.meta.json` |
| Server guide | [`docs/MCP_APPS_INTEGRATION_GUIDE.md`](docs/MCP_APPS_INTEGRATION_GUIDE.md) |
| Rules for coding agents | [`docs/MCP_APPS_AGENT_GUIDE.md`](docs/MCP_APPS_AGENT_GUIDE.md) |
| Rules for contributors | [`MCPUI.md`](MCPUI.md) |
| Try it in a real host | VS Code with Copilot Chat works today. See "Try it in a real host" in the server guide |
| Example servers (TypeScript, C#) | [`mcp/examples/`](mcp/examples/) |
| Local demo: a host, a demo server and four domains (charts, grids, pickers, design) | `npm run build && npm run demo:mcp`, then <http://127.0.0.1:8125/host/> ([`mcp/demo/`](mcp/demo/)) |

**The local demo (65 seconds):** the host calls each of the demo server's tools and shows its view: a service-health dashboard, orders in a DataGrid and a lazy TreeGrid, a meeting form with six pickers, and a brand editor. Actions go to the server or, as user turns, to the model, and the host's dark theme reaches every view. The JSON-RPC log on the right shows every message.

[![Recorded from npm run demo:mcp: an MCP Apps host renders four tools' views. Click to play the video.](docs/media/mcp/mcp-apps.png)](https://static.outcrop.us/demo/media/mcp/mcp-apps.mp4)

▶ [Watch the MCP Apps demo (MP4, 3.6 MB)](https://static.outcrop.us/demo/media/mcp/mcp-apps.mp4). *Recorded from `npm run demo:mcp`, with real MCP traffic; buttons stand in for the model.*

## CDN & Agent Discovery

The theme is deployed to Cloudflare Workers on every push.

**CDN base URL:** `https://theme.priyavijai-kalyan2007.workers.dev/`

### Key CDN Paths

All paths below are relative to the CDN base URL.

| Asset | CDN Path |
|-------|----------|
| Theme CSS | [`css/custom.css`](https://theme.priyavijai-kalyan2007.workers.dev/css/custom.css) |
| Bootstrap JS | [`js/bootstrap.bundle.min.js`](https://theme.priyavijai-kalyan2007.workers.dev/js/bootstrap.bundle.min.js) |
| Bootstrap Icons | [`icons/bootstrap-icons.css`](https://theme.priyavijai-kalyan2007.workers.dev/icons/bootstrap-icons.css) |
| Component JS/CSS | `components/<name>/<name>.js` |
| Agent Quick Ref | [`docs/AGENT_QUICK_REF.md`](https://theme.priyavijai-kalyan2007.workers.dev/docs/AGENT_QUICK_REF.md) |
| Component Reference | [`docs/COMPONENT_REFERENCE.md`](https://theme.priyavijai-kalyan2007.workers.dev/docs/COMPONENT_REFERENCE.md) |
| Design Tokens | [`docs/DESIGN_TOKENS.md`](https://theme.priyavijai-kalyan2007.workers.dev/docs/DESIGN_TOKENS.md) |
| Custom Classes | [`docs/CUSTOM_CLASSES.md`](https://theme.priyavijai-kalyan2007.workers.dev/docs/CUSTOM_CLASSES.md) |
| Live Demo | [`docs/demo/`](https://theme.priyavijai-kalyan2007.workers.dev/docs/demo/) |

### For Coding Agents

Agents working in consumer repositories should fetch [`docs/AGENT_QUICK_REF.md`](https://theme.priyavijai-kalyan2007.workers.dev/docs/AGENT_QUICK_REF.md) from the CDN to discover available assets, design tokens, and component APIs. See [`USAGE.md`](USAGE.md) for full integration instructions and HTML boilerplate.

## Maintaining the Vendored Libraries (`/lib/`)

This CDN serves copies of third-party libraries under `/lib/`, such as SignalR, Chart.js and Font Awesome. Other sites load them by exact URL and SRI hash. So **a published file never changes, and an old version keeps serving for 60 days after an upgrade**. Every build publishes which versions are current, deprecated and retired, at [`/docs/lib-deprecations.html`](https://static.knobby.io/docs/lib-deprecations.html) and [`/lib-deprecations.json`](https://static.knobby.io/lib-deprecations.json).

**To upgrade, add, remove or retire a library, follow [LIB_MAINTENANCE.md](LIB_MAINTENANCE.md).** It covers each operation as numbered steps, including Dependabot pull requests, and lists every error message with its fix. The build refuses any step you skip.

| Command | What it does |
|---|---|
| `npm run lib:deprecate -- <asset> --reason "<why>"` | Keeps the old version of an upgraded library serving for 60 days |
| `npm run lib:retire -- <asset>@<version>` | Ends a deprecated version once its 60 days are over |
| `npm run lib:record` | Adds a new library to the record, `cdn/lib-versions.json` |
| `npm run lib:verify-live` | Checks every served file on the live CDN against the record |

## Customization

### Color Palette

Defined in `src/scss/_variables.scss`:

| Token | Value | Use |
|-------|-------|-----|
| `$primary` (Blue 600) | `#1c7ed6` | Primary actions, links |
| `$gray-900` | `#0f172a` | Body text, headings |
| `$gray-100` | `#f1f5f9` | Light backgrounds |
| `$success` | `#52b788` | Success states |
| `$danger` | `#dc2626` | Error states |
| `$warning` | `#f59e0b` | Warning states |

### Key Design Tokens

| Token | Value | Bootstrap Default |
|-------|-------|-------------------|
| Base font size | `0.875rem` (14px) | 16px |
| Base spacer | `0.75rem` (12px) | 16px |
| Border radius | `0` (square) | 0.375rem |
| Font family | Inter | system-ui |
| Monospace font | JetBrains Mono | monospace |

See [docs/DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md) for the complete token reference.

## Build Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Full build (CSS + TS + JS + icons + docs + demo) |
| `npm run build:css` | SCSS compilation + autoprefixer |
| `npm run build:ts` | TypeScript compilation + IIFE wrapping + minification |
| `npm run test:unit` | Run Vitest test suite |
| `npm run test:unit:coverage` | Run tests with coverage report |
| `npm run dev` | Build and watch for SCSS changes |
| `npm run bench:chartpanel` | Time ChartPanel on a slowed CPU at many data sizes, with tables in `bench-results/chartpanel/` (run `npm run build` first) |

## Browser Support

The components support Chrome, Edge, Firefox and Safari back to
[Baseline Widely available](https://web.dev/baseline): a component uses a CSS or
JavaScript feature only after it has been in all four browsers for 30 months.
In December 2026, that means browsers from about mid-2024.
The build writes its CSS for the same browsers: `package.json` names them as `"browserslist": ["baseline widely available"]`, which autoprefixer and cssnano read.

The browsers run on these operating systems:

- Windows 11, and Windows 10 while it has enterprise updates (ESU to October 2028, and the LTSC releases)
- the supported macOS releases: 15, 26 and 27
- the supported Linux releases, including LTS releases

Brave, Opera, Vivaldi and Arc are built on Chromium and follow Chrome.

`npm run check:browser-floor` checks the Sass and TypeScript sources against the floor, and
`npm run test:structure` runs it. The floor moves when Dependabot updates the Stylelint and ESLint
Baseline plugins, which carry the Baseline data.

A feature outside the floor stays only in two cases. Either a browser without it shows its own
default and nothing breaks, such as `accent-color`. Or all four browsers support it and Baseline
does not list it, such as the deprecated `document.execCommand`. The first kind is listed in
`stylelint.config.mjs`. The second kind is marked at each use with a comment that gives the
reason. The decision is in [#347](https://github.com/priyavijaikalyan2007/b2btheme/issues/347).

## License

MIT License - See [LICENSE](LICENSE) for details.

## Disclaimer

This is an independent personal project, not affiliated with or endorsed by any
employer of its contributors. See [DISCLAIMER.md](DISCLAIMER.md) for details.

## Credits

Built on top of these open-source projects:

| Project | Use | License |
|---------|-----|---------|
| [Bootstrap 5](https://getbootstrap.com/) | Core CSS framework and grid system | MIT |
| [Bootstrap Icons](https://icons.getbootstrap.com/) | Icon library | MIT |
| [marked](https://marked.js.org/) | Markdown parsing for HelpDrawer, DocViewer | MIT |
| [highlight.js](https://highlightjs.org/) | Code syntax highlighting in rendered markdown | BSD-3-Clause |
| [KaTeX](https://katex.org/) | LaTeX math rendering in markdown | MIT |
| [Mermaid](https://mermaid.js.org/) | Diagram rendering in markdown | MIT |
| [Vditor](https://b3log.org/vditor/) | Full-featured markdown editor (MarkdownEditor component) | MIT |
| [maxGraph](https://maxgraph.github.io/maxGraph/) | Optional layout algorithms for DiagramEngine | Apache-2.0 |
| [@viz-js/viz](https://viz-js.com/) | Client-side Graphviz/dot rendering (WASM) | MIT |
| [Inter](https://rsms.me/inter/) | Primary UI typeface | OFL-1.1 |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | Monospace typeface for code | OFL-1.1 |
| [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) | SVG icon pack served at `/icons/fluent-ui/` (see [docs/ICON_PACKS.md](docs/ICON_PACKS.md)) | MIT |
| [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) | Colour emoji pack served at `/icons/fluent-emoji/` (see [docs/ICON_PACKS.md](docs/ICON_PACKS.md)) | MIT |

### Cloud Provider Icons

The `icon-packs/aws`, `icon-packs/azure` and `icon-packs/gcp` packs contain a
curated subset of architecture icons from AWS, Microsoft Azure and Google Cloud.
They are served at `/icons/<provider>/` strictly for depicting those providers'
services in architecture and infrastructure diagrams. The files have been
renamed and regrouped, and the artwork is otherwise reproduced byte for byte.
See [NOTICE.md](NOTICE.md) for attribution and terms, and
[docs/ICON_PACKS.md](docs/ICON_PACKS.md) for URLs and usage.
