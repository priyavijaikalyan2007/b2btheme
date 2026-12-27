<!-- AGENT: How a consuming app loads this library and its vendored dependencies safely. Covers SRI, the dependency closure, and the fail-fast contract. -->

# CDN Integration Guide

How to load this library and its vendored third-party dependencies from
`static.knobby.io`, verify what you loaded, and behave correctly when a load
fails.

Written for a consuming application. If you are working *inside* this
repository, the rules you must follow when writing components are in
[`AGENTS.md`](../AGENTS.md) and [`FRONTEND.md`](../FRONTEND.md); the caching
policy is in [`CDN_CONTRACT.md`](../CDN_CONTRACT.md).

---

## 1. The three surfaces

This origin serves three kinds of thing, with different guarantees. Mixing
them up is the most common integration mistake.

| Surface | Path | Versioned? | Cache | You should |
|---|---|---|---|---|
| **Theme + components** | `/css/`, `/js/`, `/components/`, `/icons/` | no — always latest | 5 min | link directly, never pin |
| **Dependency closure** | `/lib/<name>-<version>.js` | **yes** | 1 year, immutable | pin the URL *and* the hash |
| **Manifest** | `/lib-manifest.json` | n/a | `no-cache` | read at build or boot |

The first is deliberately unpinned: fixes propagate without every consumer
redeploying (ADR-139). The second is deliberately pinned: a version bump is a
new URL, which is what makes a one-year `immutable` cache honest.

## 2. Loading the theme

```html
<link rel="stylesheet" href="https://static.knobby.io/css/custom.css">
<link rel="stylesheet" href="https://static.knobby.io/icons/bootstrap-icons.css">
<script src="https://static.knobby.io/js/theme-init.js"></script>
```

`theme-init.js` must load **before** your first paint — it reads the stored
theme preference and sets `data-bs-theme` on `<html>`, so loading it late
causes a flash of the wrong theme.

Individual components are opt-in, one stylesheet and one script each:

```html
<link rel="stylesheet" href="https://static.knobby.io/components/toast/toast.css">
<script src="https://static.knobby.io/components/toast/toast.js"></script>
```

### Why these tags carry no `integrity`, and why that is not an oversight

SRI pins a hash to an exact sequence of bytes. These paths are deliberately
**unversioned and always-latest**, so their bytes change on every release —
an `integrity` attribute would brick every consuming page the moment we ship
a fix, which is the opposite of what it is for.

That trade-off was decided explicitly in ADR-139: for assets on an origin
inside the same trust boundary, "latest + an additive-only contract + CI drift
guards" preserves the ability to ship fixes without a fleet-wide redeploy.
The trust anchor here is the Cloudflare account, not the hash.

Third-party code is the opposite case — a different trust boundary, and a
version you chose rather than one we ship. That is why everything under
`/lib/` **is** versioned, immutable, and hash-published, and why you should
pin it. If you ever find yourself wanting SRI on `/css/custom.css`, what you
actually want is a pinned release channel; raise it rather than hand-rolling
a hash that our next deploy will invalidate.

## 3. Loading a vendored dependency

Read the manifest, then build the tag from it. **Do not transcribe hashes by
hand** — the whole reason the manifest exists is that a URL and its hash must
change together, and a human copying one and not the other produces a page
that cannot load at all.

```js
const lib = await fetch("https://static.knobby.io/lib-manifest.json")
    .then((r) => r.json());

function loadLib(name)
{
    const asset = lib.assets[name];

    if (!asset)
    {
        // There is no safe default here. See §5.
        throw new Error(`[lib] ${name} is not published; refusing to continue`);
    }

    return new Promise((resolve, reject) =>
    {
        const tag = document.createElement("script");

        tag.src = "https://static.knobby.io" + asset.url;
        tag.integrity = asset.integrity;    // sha384-…
        tag.crossOrigin = "anonymous";      // mandatory — see below
        tag.onload = () => resolve(window[asset.global]);
        tag.onerror = () => reject(new Error(`[lib] ${name} failed to load`));

        document.head.appendChild(tag);
    });
}

const DOMPurify = await loadLib("dompurify");
```

**`crossorigin="anonymous"` is not optional.** Setting `integrity` makes the
request CORS even for a `<script src>`. Omit the attribute and the browser
refuses the response before it checks the hash, so *every* protected tag fails.
That is also why `/lib/*` is served with `Access-Control-Allow-Origin: *`.

### What is published

Read `lib.assets` rather than this table — it is generated, this is not.

| Asset | Global | Notes |
|---|---|---|
| `dompurify` | `window.DOMPurify` | Served at **3.5.1**. Ribbon needs it for gallery `preview` HTML (§5). See the warning in §6. |
| `maxgraph` | `window.maxgraph` | ESM bundled to IIFE; a drop-in for code already reading `window.maxgraph` |
| `signalr` | `window.signalR` | |
| `cytoscape` | `window.cytoscape` | |
| `chart.js` | `window.Chart` | Also at `/vendor/chart.js/` unversioned, for existing consumers |
| `chartjs-chart-matrix` | `window["chartjs-chart-matrix"]` | Registers the `matrix` chart type with `window.Chart`, so load `chart.js` first |
| `luxon` | `window.luxon` | Dates and times with time zones |
| `chartjs-adapter-luxon` | — (sets `Chart._adapters._date`) | The Luxon date adapter for Chart.js's time axis. Load `chart.js` and `luxon` first |
| `chartjs-plugin-annotation` | `window["chartjs-plugin-annotation"]` | Registers the annotation plugin with `window.Chart`, so load `chart.js` first |
| `chartjs-plugin-zoom` | `window.ChartZoom` | Registers the zoom plugin with `window.Chart`, so load `chart.js` first |
| `font-awesome` | — (stylesheet) | `/lib/font-awesome-6.5.1/css/all.min.css`. See below. |
| `inter` | — (stylesheet) | `/lib/inter-5.3.2/inter.css`: the theme's text font, Inter, with its woff2 files beside it. Load it before the theme CSS, in place of Google Fonts. See `docs/FONT_GUIDE.md`. |
| `jetbrains-mono` | — (stylesheet) | `/lib/jetbrains-mono-5.3.1/jetbrains-mono.css`: the theme's code font, JetBrains Mono 400 and 700. |
| `bootstrap-icons` | — (stylesheet) | `/lib/bootstrap-icons-1.13.1/bootstrap-icons.min.css`, with its fonts beside it. Hashed and served with CORS, so a page that loads it with `crossorigin` can read its rules. `/icons/bootstrap-icons.css` stays for pages that need neither. |
| `bootstrap` | `window.bootstrap` | Bootstrap's JS bundle with an SRI hash. A page that already loads `/js/bootstrap.bundle.min.js` must not load it again; a second copy doubles every `data-bs-toggle`. |

### Markdown editing

If you use `createMarkdownEditor`, **there is nothing to configure**. The
component points vditor at this origin's mirror of its full dependency tree
(`/lib/vditor-3.11.3/`), so vditor's markdown engine, icons, language pack and
optional renderers no longer come from `unpkg.com`.

The one caveat worth knowing: those chunks are injected by vditor itself and
therefore carry no `integrity` attribute. Serving them here removes
third-party trust, but they cannot be hash-verified the way the single-file
assets are.

### Icon fonts

`font-awesome` is CSS plus webfonts, so it is a versioned directory rather
than a single script:

```html
<link rel="stylesheet"
      href="https://static.knobby.io/lib/font-awesome-6.5.1/css/all.min.css"
      integrity="sha384-t1nt8BQoYMLFN5p42tRAtuAAFQaCQODekUVeKKZrEnEyp4H2R0RHFz0KWpmj7i8g"
      crossorigin="anonymous">
```

**6.5.1 is the only version served.** If your pages currently load 6.4.0,
move them — 6.5.1 defines 2518 `fa-` classes and is a verified strict
superset of all 92 the apps use, so consolidating loses nothing.

The stylesheet is hashed; the `@font-face` files it pulls cannot be, because
CSS has no way to express integrity for them. Acceptable here where it would
not be for executable code: a substituted font renders wrong glyphs, it does
not run.

### Icon packs

SVG icon packs are served at `/icons/<pack>/`: Fluent UI System Icons and the
AWS, Azure and Google Cloud architecture icons, each with a manifest, its
licence and attribution. See the [Icon Packs guide](ICON_PACKS.md).

**Bootstrap and bootstrap-icons are served at their original paths too**,
and have been for longer:

```html
<script src="https://static.knobby.io/js/bootstrap.bundle.min.js"></script>
<link rel="stylesheet" href="https://static.knobby.io/icons/bootstrap-icons.css">
```

These are latest-channel paths, so they carry no hash for the reason given in
§2. For a hash, or to read the icon stylesheet's rules from another origin,
use the `/lib/` entries `bootstrap` and `bootstrap-icons` from the manifest. Migrating to them from `jsdelivr` is safe: this origin serves
bootstrap-icons 1.13.1, a strict superset of every `bi-` class the apps use.

While verifying that, three `bi-` classes turned out to resolve in **neither**
1.11.3 nor 1.13.1 — they render nothing today, and are worth fixing
independently of this migration:

| Used | Problem | Intended |
|---|---|---|
| `bi-bi-arrow-right` | doubled prefix | `bi-arrow-right` |
| `bi-folder-open` | a Font Awesome name, not a Bootstrap one | `bi-folder2-open` |
| `bi-trash-alt` | a Font Awesome name, not a Bootstrap one | `bi-trash` |

Each is a **single self-contained file**. None of them fetches a further
module at runtime, which is asserted at build time from the bundler's own
dependency graph rather than claimed — see `specs/2026-10-04-dependency-closure.prd.md`.

### Upgrading

A version bump is a **new URL**. Because you read the URL and the hash from the
same manifest fetch, you get both halves of the change at once, which is the
failure mode this design exists to prevent.

### Deprecations: you have 60 days

When a newer version replaces one, **the old URL keeps serving its exact bytes
for 60 days. After that, any deploy may make it return 404** (#147). A page that pins a URL and its hash
keeps working through that window, and must move before it ends.

How to find out, without reading this page again:

- **Poll `https://static.knobby.io/lib-deprecations.json`.** For each
  deprecated version it gives `url`, `retireAfter`, `daysRemaining`,
  `replacement` and `reason`, and it lists retirements from the last 90 days.
  `/lib-manifest.json` has the same `deprecated` and `retired` fields.
- **Watch the response headers.** Every request to a deprecated path returns:

  ```
  Deprecation: @1796083200
  Sunset: Sat, 30 Jan 2027 00:00:00 GMT
  Link: </lib/signalr-10.0.11.js>; rel="successor-version"
  ```

  `Sunset` is the last day the path is guaranteed to serve. Any deploy after
  it may make the path return 404.
- **Read the page:** `https://static.knobby.io/docs/lib-deprecations.html`.

Only a version with a security advisory skips the 60 days. It is retired at
once, and the CHANGELOG says why.

This repository's own components read the manifest, so they always load the
current version and never see a deprecation.

### Libraries this origin does NOT serve

Seven libraries are read from `window` but fetched from jsdelivr, not from
here: **marked, highlight.js, KaTeX, Mermaid, @viz-js/viz, MathLive and
CodeMirror 6**. They are optional by design and most consumers never load
them. Vendoring them all would add roughly 7 MB to this CDN, for renderers
a page uses only if it has diagrams or maths.

So they are **hashed rather than vendored** (DEBT-SEC-5, ADR-189, and MathLive added by ADR-191). The hash
of each recommended build is published at `/third-party-sri.json`, in the
same shape as `/lib-manifest.json`:

| Asset | Version | Type | Requirement |
|---|---|---|---|
| marked | 15.0.7 | script | required |
| highlight.js | 11.11.1 | script | optional |
| highlight.js-theme | 11.11.1 | stylesheet | optional |
| katex | 0.16.22 | script | optional |
| katex-css | 0.16.22 | stylesheet | optional |
| mermaid | 11.17.2 | script | optional |
| mathlive | 0.111.1 | script | optional |
| viz | 3.11.0 | script | optional |

Each component README gives the tags with the hash already filled in. If you
build them yourself, the shape is:

```html
<script src="https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js"
        integrity="sha384-H+hy9ULve6xfxRkWIh/YOtvDdpXgV2fmAGQkIDTxIgZwNoaoBal14Di2YTMR6MzR"
        crossorigin="anonymous"></script>
```

**`crossorigin="anonymous"` is not optional.** Without it the browser makes
an opaque request to the other origin and cannot read the body in order to
hash it. It then **skips** the integrity check instead of failing it. The script then
runs unverified, and the tag still looks protected.

This repository does not own these builds, so a hash here is a statement
about a named immutable URL and not custody of the bytes. `npm run sri:verify`
refetches every URL and compares. A versioned jsdelivr URL is immutable, so a
mismatch is a supply-chain incident rather than a version bump.

**CodeMirror 6 is the exception, and it cannot be fixed here.** An `integrity`
attribute attaches to a `<script src>` tag. It cannot attach to an import
specifier inside a module, and `components/codeeditor/README.md` documents
CodeMirror as fifteen bare ESM imports. Those arrive unverified whatever this
repository publishes. If you need the guarantee, bundle CodeMirror into one
self-contained file and hash that file, or serve it from an origin you
control.

## 4. Static tags, if you cannot fetch the manifest at runtime

Generate them at build time from the manifest and commit the result. Never
hand-maintain the hash.

```html
<script src="https://static.knobby.io/lib/dompurify-3.5.1.js"
        integrity="sha384-0wW2WsM7JTc/TTsxe+kNSzU+dvZH64ADzDeTAofsegjyZ0zHFqR13c2PNlRYidAV"
        crossorigin="anonymous"></script>
```

If the hash and the file ever disagree the browser refuses to execute the
script — a hard failure, not a silent one. That is the intended behaviour, and
it is why §5 matters.

## 5. When a load fails — the part that actually matters

**Moving an asset to this origin gives you a fixable host, not a guarantee of
presence.** Any runtime fetch can be absent: a deploy in flight, a DNS blip, a
corporate proxy, an SRI mismatch. What makes absence safe rather than
destructive is what *your* code does next.

The rule this library follows internally, and the one we ask consumers to
follow (ADR-148):

> 1. **A degraded component may never report success.**
> 2. **A degraded component may never participate in a write.**

and its deciding question:

> **Can a caller tell "there is nothing" from "I could not find out"?**

If it cannot, the second answer eventually gets persisted as the first. That is
not hypothetical: a mock graph substituted for a failed CDN import answered
`serialize()` with an empty document, an autosave wrote it over live sessions,
and they were not recoverable.

```js
// WRONG — the shape that destroyed data.
let sanitizer;
try { sanitizer = await loadLib("dompurify"); }
catch { sanitizer = { sanitize: (s) => s }; }   // silently disables sanitizing

// RIGHT — the feature is unavailable and says so.
let sanitizer = null;
try { sanitizer = await loadLib("dompurify"); }
catch (err)
{
    logError("Sanitizer unavailable; rich text is disabled", err);
    disableRichTextEditing("Could not load the sanitizer. Reload to try again.");
}
```

A legitimate degraded mode **announces itself and withdraws from authority** —
read-only when the write path is down, a value labelled stale, an empty state
that says it could not load. What is prohibited is a stand-in indistinguishable
from the real thing.

### SpineMap throws when a picker bundle is missing (2026-10-16, breaking)

**If you render a SpineMap popover field backed by a library picker, load
that picker's bundle.** SpineMap used to mount a plain text input when the
factory was absent. It now throws, naming the missing global and what to
load.

```js
// Loading spinemap.js without sprintpicker.js previously gave you an
// editable text box. It now throws:
//   SpineMap cannot build its "sprintpicker" popover field, because
//   createSprintPicker is not defined. Load the sprintpicker bundle
//   before spinemap.js, or remove that field from popoverFields.
```

Affected field types: `datepicker`, `timepicker`, `durationpicker`,
`cronpicker`, `timezonepicker`, `periodpicker`, `colorpicker`, `codeeditor`,
`maskedentry`, `sprintpicker`, `fontdropdown`, `editablecombobox`,
`multiselectcombo`, `tagger`, `peoplepicker`, `richtextinput`,
`markdowneditor` and `symbolpicker`. Native field types such as `text`,
`textarea`, `select`, `checkbox`, `range` and `link` are unaffected, because
they render their own input rather than borrowing one.

**Three of these were previously losing data.** The stand-in for
`multiselectcombo`, `tagger` and `peoplepicker` exposed `getValue()`, while
those adapters read through `getSelected()` and `getTags()`. Everything a
user typed into the substitute was discarded and the field answered empty.
If you relied on the old behaviour for those three, you were not reading
user input at all.

To keep a field working without its bundle, remove it from `popoverFields`
rather than letting the mount fail.

### RibbonBuilder refuses to pick an icon without SymbolPicker (2026-10-16, breaking)

**If you mount a RibbonBuilder, load `symbolpicker.js`.** The icon field in
the properties panel used to open a second, curated picker when
`createSymbolPicker` was absent. That picker carried 176 hand-listed
Bootstrap Icons in eight categories, a small fraction of the icon font, so a
designer searching for anything outside the list was told "No icons found". The curated picker is gone and the button now
throws.

```js
// Mounting still works without the bundle, because a ribbon with no icon
// field never opens the picker. Clicking the pick button throws:
//   RibbonBuilder cannot open its icon picker, because createSymbolPicker
//   is not defined. Load the symbolpicker bundle before ribbonbuilder.js.
```

A `createSymbolPicker` that is present but throws now surfaces at `show()`
instead of hiding the host and leaving the designer with the short list.

### DiagramEngine refuses a broken embed instead of drawing one (2026-10-16, breaking)

**If a diagram object carries an `embed`, load that component's bundle.**
A missing factory used to draw a dashed grey box with a puzzle icon and the
component name. That looks like a deliberate part of a diagram, so a broken
embed read as a designed one and nobody went looking. The same box stood in
for a factory that threw.

```js
// Loading diagramengine.js without datagrid.js previously drew a dashed
// box reading "datagrid". It now throws:
//   DiagramEngine cannot mount its "datagrid" embed, because
//   createDataGrid is not defined. Load the datagrid bundle before
//   diagramengine.js, or remove the embed from the object.
```

Embeds mount from a `requestAnimationFrame` callback, so the refusal
arrives as an uncaught error rather than from `addObject`. The rest of the
diagram still renders. Listen on `window` for `error` if you report these.

**A render()-only embed must carry `options.content`.** Components such as
MarkdownRenderer expose `render(content, target)` and hold no content of
their own, so the embed definition is the only place content can come
from. DiagramEngine used to pass the literal string `"**Embedded
content**"`, which means every MarkdownRenderer embed on every diagram
showed those two words in place of what its author wrote. An empty string
is accepted, because empty is an answer. Anything else throws.

### Toolbar requires the tooltip its types already declared (2026-10-16, breaking)

**Every tool, split button and gallery must declare a `tooltip`.** All
three types have declared it required since they were written, with the
comment "Required for accessibility", because it is the accessible name of
a button that may show nothing but an icon. A type cannot enforce that
against a host written in JavaScript, and an omitted tooltip used to reach
the DOM as `title="undefined"` and `aria-label="undefined"`, with a
Bootstrap trigger attached to show the word "undefined" on hover. A screen
reader read the fabricated name out.

```js
// Omitting the tooltip previously built a button announced as
// "undefined". It now throws:
//   Toolbar tool "save" has no tooltip. The tooltip is the accessible
//   name of an icon-only button, so every tool, split button and gallery
//   must declare one.
```

A whitespace-only tooltip is treated as absent, because it names nothing.
The item types that declare `tooltip?` optional are unaffected: inputs,
dropdowns, labels, checkboxes, switches, numbers and colour pickers each
carry their own visible label.

### Ribbon gallery previews require DOMPurify (2026-11-10, breaking)

**A gallery option with `preview` HTML needs DOMPurify on the page.** The
Ribbon inserts that HTML only through `DOMPurify.sanitize()`, and throws
without it when it builds the gallery. Until now it fell back to two
regexes, which `<scr<script>ipt>` passes. Its check for DOMPurify also
missed the browser build, which is a function, so every page took the
regexes, even pages that loaded DOMPurify (CodeQL alerts #3 and #5,
ADR-258).

```js
// A gallery option with preview HTML, and no DOMPurify on the page,
// now throws:
//   [Ribbon] gallery option "heading1" has preview HTML, which needs
//   DOMPurify. Load DOMPurify (window.DOMPurify) before the Ribbon, or
//   give the option an icon, a color or a label instead.
const DOMPurify = await loadLib("dompurify");   // or the static tag in §4
createRibbon({ tabs: [...] }, "ribbon-host");
```

**To migrate**, load DOMPurify before the Ribbon, or replace `preview`
with `icon`, `color` or a plain `label`. Pages that already load DOMPurify
need no change. Their previews now go through it, as intended. Options
without `preview` are unaffected, and the A2UI catalog does not expose
`preview`.

### ChartPanel needs a part for each feature it draws (2026-12-22, breaking for zoomable charts)

**A zoomable ChartPanel now needs Slider on the page.** Since 2026-12-22, a
chart with `zoomable: true` shows a range slider of its times under the
chart. Without `slider.js`, the chart shows "Slider is not loaded." in place
of the chart. A chart that does not zoom needs no Slider.

Each feature of ChartPanel needs its own parts. A chart that lacks one shows
a literate error in place of the chart. It never draws without the part, and
never draws a part of itself. Load each part after Chart.js and before
`chartpanel.js`.

| Feature | Load | Without it |
|---|---|---|
| Every chart | `chart.js` (`window.Chart`) | "Chart.js is not loaded." |
| A time axis, `xAxis.type: "time"` | `luxon`, then `chartjs-adapter-luxon` | "The Chart.js date adapter is not loaded." A time string or a time zone without Luxon throws, and the error names Luxon. |
| Lines, bands or markers | `chartjs-plugin-annotation` | "The chart annotation plugin is not loaded." |
| Markers | HoverCard: `hovercard.js` and `hovercard.css` | "HoverCard is not loaded." |
| `zoomable: true` | `chartjs-plugin-zoom`, and Slider: `slider.js` and `slider.css` | "The chart zoom plugin is not loaded.", or "Slider is not loaded." |

```html
<!-- A zoomable chart with a time axis. These hashes match lib.assets today: read them from it (section 3). -->
<script src="https://static.knobby.io/lib/chart.js-4.5.1.js"
        integrity="sha384-jb8JQMbMoBUzgWatfe6COACi2ljcDdZQ2OxczGA3bGNeWe+6DChMTBJemed7ZnvJ"
        crossorigin="anonymous"></script>
<script src="https://static.knobby.io/lib/luxon-3.7.2.js"
        integrity="sha384-MPG/j0tMZel8D/wdSK2M2n+fUXFQ6lHE3r5wnJZ25xVC8KKtBOvT9BGMOmLfSxGT"
        crossorigin="anonymous"></script>
<script src="https://static.knobby.io/lib/chartjs-adapter-luxon-1.3.1.js"
        integrity="sha384-7cWzHabR6ZyfMWzZgVssYaOQRTccHUWZ0F09AanlF3RAJ/JNyFnIma2JTYIVKEUP"
        crossorigin="anonymous"></script>
<script src="https://static.knobby.io/lib/chartjs-plugin-zoom-3.0.2.js"
        integrity="sha384-2Sy2OtYjj5HL+3RIPPXqceG6z7wB+96eO7Ud1ZMQiOBCNzt/WSq6zNPfwQWdtrVY"
        crossorigin="anonymous"></script>
<link rel="stylesheet" href="https://static.knobby.io/components/slider/slider.css">
<script src="https://static.knobby.io/components/slider/slider.js"></script>
<link rel="stylesheet" href="https://static.knobby.io/components/chartpanel/chartpanel.css">
<script src="https://static.knobby.io/components/chartpanel/chartpanel.js"></script>
```

**To migrate**, add `slider.js` and `slider.css` to each page with a
zoomable chart. A zoomable chart was possible only from 2026-12-21, one day
before. A page with plain charts loads Chart.js and ChartPanel alone, as
before.

The date-fns adapter, `/lib/chartjs-adapter-date-fns-3.0.0.js`, is
deprecated. It is served until 2027-02-19 (see Deprecations, in section 3).
A page that gives its times as numbers or `Date` objects keeps working with
it until then. Time strings and time zones need Luxon.

An agent's host needs none of this by hand. The agent catalog lists
ChartPanel's libraries and components, and the host loads them all.

### This library will now throw at you

Two consequences of ADR-148 that consuming code must handle:

```js
// A picker whose container does not resolve THROWS. It used to return an
// object whose getValue() answered with a fabricated setting, which a host
// then saved over the user's real one.
const picker = createOrientationPicker({ container: "#maybe-missing" });

// DynamicFormSwitcher refuses to return a partial form, naming the fields
// it could not read. Saving a partial form would overwrite stored values
// with defaults.
try { await api.save(form.getValues()); }
catch (err) { showError(err.message); }   // do NOT save anything
```

## 6. Pin your own dependencies, not just your hosts

Serving a library from this origin removes third-party *trust*. It does not
make the library safe.

Vendoring DOMPurify put it under this repository's `npm audit` for the first
time and surfaced **19 open advisories against 3.2.4** — the version several
apps pin — including cross-site-scripting bypasses. That is a sanitizer with
known holes, and moving where it is fetched from would not have closed one of
them.

**Check the version you depend on, not only the host you fetch it from.** This
origin serves DOMPurify at 3.5.1; if your application pins an older one
anywhere else, that pin is the exposure.

## 7. Using the components from an AI agent

The build publishes what an agent needs to *describe* these components over
**A2UI** and **MCP Apps** (ADR-219), and the adapter that *renders* them in A2UI
hosts (ADR-220).

- **The A2UI catalog** is `https://static.outcrop.us/a2ui/catalog/v1.json`.
  That URL is its `catalogId`: put it in your surface's `catalogId` as
  written. It re-exports the A2UI v0.9.1 basic catalog, so an agent can compose
  `Row`, `Column`, `Text` and the rest around our components on one surface.
  Within `v1` it only grows; a breaking change publishes `v2` and `v1` stays
  served.
- **Per-component option schemas** are at `/schemas/<name>.options.json`, for
  the components in the catalog.
- **The MCP Apps metadata** is `/mcp/renderer.meta.json`: the `_meta.ui` block,
  with the CSP origins the renderer view loads from.
- **The A2UI adapter** is `/a2ui/adapter/v1.js` (ESM, types at `v1.d.ts`).
  Import it into a page that runs Google's A2UI renderer and call
  `createOutcropCatalog(webCore, { assetBaseUrl: "https://static.outcrop.us" })`;
  every catalog component then renders as an `<outcrop-*>` element. Your page
  links `/css/custom.css` itself (or opts in to `injectBaseTheme: true`). The
  full host guide is [`A2UI_INTEGRATION_GUIDE.md`](A2UI_INTEGRATION_GUIDE.md).

`static.outcrop.us` is the host-neutral name for this same origin (D13), so
nothing an agent reads names a consuming app. Not every component is in the
catalog yet: `/agentui-report.json` lists the ones left out and why. The MCP
Apps view and server helper arrive with **#19**. The cache rules and the
versioning promise are in [`CDN_CONTRACT.md`](../CDN_CONTRACT.md) §2c.

## 8. Related reading

- [`CDN_CONTRACT.md`](../CDN_CONTRACT.md) — caching policy, the `/lib/` contract, version-bump rules
- [`APPS_TEAM_USAGE_GUIDE.md`](APPS_TEAM_USAGE_GUIDE.md) — factory naming, renames, CI guards
- [`GETTING_STARTED.md`](GETTING_STARTED.md) — first integration
- [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) — common load failures
- `specs/2026-10-04-no-fabricated-reads.prd.md` — the fail-fast rule in full (ADR-148)
- `specs/2026-10-04-dependency-closure.prd.md` — why the closure is served this way (ADR-149)
