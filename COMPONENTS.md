<!-- AGENT: Registry of custom components shipped with the enterprise theme. -->

# Components

> **Consuming these components from an application?** Start with
> [docs/CDN_INTEGRATION_GUIDE.md](docs/CDN_INTEGRATION_GUIDE.md) — how to load
> the theme and each component from `static.knobby.io`, how to pin and verify
> the vendored third-party libraries with Subresource Integrity, and what your
> code must do when a load fails. A component that cannot initialise now
> **throws** rather than returning a usable-looking stand-in (ADR-148), so
> integrating code has to handle it.


Custom components built on the Enterprise Bootstrap Theme.

## ErrorDialog

Displays literate error messages in a Bootstrap 5 modal with user-friendly narrative and collapsible technical details.

| Asset | Path |
|-------|------|
| CSS | `dist/components/errordialog/errordialog.css` |
| JS | `dist/components/errordialog/errordialog.js` |
| Types | `dist/components/errordialog/errordialog.d.ts` |

**Requires:** Bootstrap JS (Modal API), Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/errordialog/errordialog.js"></script>
<script>
    showErrorDialog("container-id", {
        title: "Save Failed",
        message: "Could not save the document.",
        suggestion: "Try again in a moment.",
        errorCode: "DOC_SAVE_001"
    });
</script>
```

**Usage (ES module):**

```js
import { showErrorDialog } from "./dist/components/errordialog/errordialog.js";

showErrorDialog("container-id", {
    title: "Save Failed",
    message: "Could not save the document."
});
```

See `components/errordialog/README.md` for full documentation.

## EditableComboBox

A combined text input and dropdown list that allows free text entry or selection from a filterable list of options. Supports substring filtering, keyboard navigation, item grouping, size variants, and the WAI-ARIA combobox pattern.

| Asset | Path |
|-------|------|
| CSS | `dist/components/editablecombobox/editablecombobox.css` |
| JS | `dist/components/editablecombobox/editablecombobox.js` |
| Types | `dist/components/editablecombobox/editablecombobox.d.ts` |

**Requires:** Bootstrap CSS (input-group, form-control, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/editablecombobox/editablecombobox.js"></script>
<script>
    var combo = createEditableComboBox("container-id", {
        items: [{ label: "Apple" }, { label: "Banana" }, { label: "Cherry" }],
        placeholder: "Pick a fruit...",
        onSelect: function(item) { console.log("Selected:", item.label); }
    });
</script>
```

**Usage (ES module):**

```js
import { createEditableComboBox } from "./dist/components/editablecombobox/editablecombobox.js";

const combo = createEditableComboBox("container-id", {
    items: [{ label: "Red" }, { label: "Green" }, { label: "Blue" }],
    onSelect: (item) => console.log("Selected:", item.label)
});
```

See `components/editablecombobox/README.md` for full documentation.

## DatePicker

A calendar date picker with day, month, and year navigation views. Supports manual input with configurable format, week numbers, locale-aware first day of week, min/max date constraints, and format hint with help tooltip.

| Asset | Path |
|-------|------|
| CSS | `dist/components/datepicker/datepicker.css` |
| JS | `dist/components/datepicker/datepicker.js` |
| Types | `dist/components/datepicker/datepicker.d.ts` |

**Requires:** Bootstrap CSS (input-group, form-control, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/datepicker/datepicker.js"></script>
<script>
    var picker = createDatePicker("container-id", {
        format: "yyyy-MM-dd",
        firstDayOfWeek: 0,
        onSelect: function(date) { console.log("Selected:", date); }
    });
</script>
```

See `components/datepicker/README.md` for full documentation.

## TimePicker

A time-of-day picker with spinner columns for hours, minutes, and seconds. Supports 12-hour and 24-hour formats, optional timezone selector with searchable IANA timezone dropdown, and format hint with help tooltip.

| Asset | Path |
|-------|------|
| CSS | `dist/components/timepicker/timepicker.css` |
| JS | `dist/components/timepicker/timepicker.js` |
| Types | `dist/components/timepicker/timepicker.d.ts` |

**Requires:** Bootstrap CSS (input-group, form-control, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/timepicker/timepicker.js"></script>
<script>
    var picker = createTimePicker("container-id", {
        clockMode: "24",
        showSeconds: true,
        onSelect: function(time) { console.log("Selected:", time); }
    });
</script>
```

See `components/timepicker/README.md` for full documentation.

## DurationPicker

A duration/interval picker with configurable unit patterns and ISO 8601 support. Supports 17 unit patterns (d-h-m, h-m-s, w, fn, mo, q, y, etc.), carry mode, manual ISO 8601 and shorthand input, and format hint with help tooltip.

| Asset | Path |
|-------|------|
| CSS | `dist/components/durationpicker/durationpicker.css` |
| JS | `dist/components/durationpicker/durationpicker.js` |
| Types | `dist/components/durationpicker/durationpicker.d.ts` |

**Requires:** Bootstrap CSS (input-group, form-control, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/durationpicker/durationpicker.js"></script>
<script>
    var picker = createDurationPicker("container-id", {
        pattern: "h-m",
        onChange: function(val) { console.log("Duration:", val); }
    });
</script>
```

See `components/durationpicker/README.md` for full documentation.

## ProgressModal

A modal dialog for displaying progress of long-running operations. Supports indeterminate (spinner) and determinate (progress bar) modes, stepped progress, a scrollable timestamped detail log with copy-to-clipboard, and Cancel/Retry/Close lifecycle management.

| Asset | Path |
|-------|------|
| CSS | `dist/components/progressmodal/progressmodal.css` |
| JS | `dist/components/progressmodal/progressmodal.js` |
| Types | `dist/components/progressmodal/progressmodal.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/progressmodal/progressmodal.js"></script>
<script>
    var modal = showProgressModal({ title: "Processing..." });
    modal.logInfo("Starting operation...");
    modal.setStatus("Working...");
    // ... later
    modal.logSuccess("Done!");
    modal.complete("Operation finished.");
</script>
```

See `components/progressmodal/README.md` for full documentation.

## TimezonePicker

A searchable dropdown selector for IANA timezones grouped by geographic region, with UTC offset display and a live clock showing the current time in the selected timezone.

| Asset | Path |
|-------|------|
| CSS | `dist/components/timezonepicker/timezonepicker.css` |
| JS | `dist/components/timezonepicker/timezonepicker.js` |
| Types | `dist/components/timezonepicker/timezonepicker.d.ts` |

**Requires:** Bootstrap CSS (input-group, form-control, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/timezonepicker/timezonepicker.js"></script>
<script>
    var picker = createTimezonePicker("container-id", {
        timezone: "America/New_York",
        onSelect: function(tz) { console.log("Selected:", tz); }
    });
</script>
```

See `components/timezonepicker/README.md` for full documentation.

## CronPicker

A visual builder for extended 6-field CRON expressions (second, minute, hour, day-of-month, month, day-of-week) with presets, mode-based field editors, human-readable descriptions, and bidirectional raw expression editing.

| Asset | Path |
|-------|------|
| CSS | `dist/components/cronpicker/cronpicker.css` |
| JS | `dist/components/cronpicker/cronpicker.js` |
| Types | `dist/components/cronpicker/cronpicker.d.ts` |

**Requires:** Bootstrap CSS (form-control, form-select, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/cronpicker/cronpicker.js"></script>
<script>
    var picker = createCronPicker("container-id", {
        value: "0 0 9 * * 1-5",
        onChange: function(expr) { console.log("Expression:", expr); }
    });
</script>
```

See `components/cronpicker/README.md` for full documentation.

## MarkdownEditor

A Bootstrap 5-themed Markdown editor wrapper around Vditor with tab/side-by-side layout modes, collapsible panes, inline selection toolbar, GFM support, Mermaid/Graphviz/PlantUML diagram rendering, export, and optional modal hosting. All HTML output is sanitised via DOMPurify.

| Asset | Path |
|-------|------|
| CSS | `dist/components/markdowneditor/markdowneditor.css` |
| JS | `dist/components/markdowneditor/markdowneditor.js` |
| Types | `dist/components/markdowneditor/markdowneditor.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS, Bootstrap JS (Modal API for modal hosting), [Vditor](https://github.com/Vanessa219/vditor) >= 3.8.13 (CDN), [DOMPurify](https://github.com/cure53/DOMPurify) (**served by this origin**
at 3.4.16 with a published hash, strongly recommended).

**Usage (script tag):**

```html
<link rel="stylesheet" href="https://static.knobby.io/lib/vditor-3.11.3/dist/index.css">
<script src="https://static.knobby.io/lib/vditor-3.11.3/dist/index.min.js"
        integrity="sha384-U3uDjFUho9lrnd+wrLXACkBco76jHQMUhA7EHToKb+1UUi/oC5DYDX07uT/P5ecn"
        crossorigin="anonymous"></script>
<script src="https://static.knobby.io/lib/dompurify-3.5.1.js"
        integrity="sha384-0wW2WsM7JTc/TTsxe+kNSzU+dvZH64ADzDeTAofsegjyZ0zHFqR13c2PNlRYidAV"
        crossorigin="anonymous"></script>
<script src="dist/components/markdowneditor/markdowneditor.js"></script>
<script>
    var editor = createMarkdownEditor("container-id", {
        title: "My Document",
        value: "# Hello\n\nStart editing...",
        onChange: function(value) { console.log("Changed"); }
    });
</script>
```

See `components/markdowneditor/README.md` for full documentation including security guidance.

## StatusBar

A fixed-to-bottom viewport status bar with configurable label/value regions separated by pipe dividers. Text is natively selectable for Ctrl+C clipboard copying. Supports dynamic region add/remove, O(1) value updates, and sets a `--statusbar-height` CSS custom property on `<html>` for layout offset.

| Asset | Path |
|-------|------|
| CSS | `dist/components/statusbar/statusbar.css` |
| JS | `dist/components/statusbar/statusbar.js` |
| Types | `dist/components/statusbar/statusbar.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS (optional, for region icons). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/statusbar/statusbar.js"></script>
<script>
    var bar = createStatusBar({
        regions: [
            { id: "status", icon: "bi-circle-fill", value: "Connected" },
            { id: "env", label: "Environment:", value: "Production" },
            { id: "user", label: "User:", value: "jsmith" }
        ]
    });
    bar.setValue("user", "adoe");
</script>
```

See `components/statusbar/README.md` for full documentation.

## Sidebar

A dockable, floatable, resizable sidebar panel component that acts as a container for other components. Supports docking to left/right viewport edges, free-positioned floating with drag-based positioning, collapsing to a 40px icon strip, resizing via drag handles, tab grouping when multiple sidebars share the same dock edge, and drag-to-dock with visual drop zones.

| Asset | Path |
|-------|------|
| CSS | `dist/components/sidebar/sidebar.css` |
| JS | `dist/components/sidebar/sidebar.js` |
| Types | `dist/components/sidebar/sidebar.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/sidebar/sidebar.js"></script>
<script>
    var sb = createDockedSidebar({
        title: "Explorer",
        icon: "bi-folder",
        dockPosition: "left",
        width: 280
    });
    sb.getContentElement().innerHTML = "<p style='padding:1rem'>My content</p>";
</script>
```

See `components/sidebar/README.md` for full documentation.

## NavRail

App-level primary navigation component. Pins to the left or right edge of the viewport with two states: a collapsed icon-only rail (~48px) and an expanded categorized drawer (~240px). Supports an optional brand/tenant header, delegating search row, category groupings, items with icons/labels/tooltips/pill-or-dot badges, sub-pages (indented when expanded, flyout when collapsed), active-page highlight (stripe + tint), a chevron toggle button, localStorage collapsed-state persistence, and keyboard navigation. Emits `onNavigate(id, item)` — the host app owns routing and content rendering. Publishes `--navrail-left-width` / `--navrail-right-width` CSS custom properties for layout offset and fully supports dark mode via `--theme-navrail-*` tokens.

| Asset | Path |
|-------|------|
| CSS | `dist/components/navrail/navrail.css` |
| JS | `dist/components/navrail/navrail.js` |
| Types | `dist/components/navrail/navrail.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/navrail/navrail.js"></script>
<script>
    var nav = createNavRail({
        container: document.getElementById("app-shell"),
        position: "left",
        header: { brandInitials: "K", title: "Knobby IO", subtitle: "Pro plan" },
        categories: [
            { id: "workspace", label: "Workspace", items: [
                { id: "overview", icon: "bi-speedometer2", label: "Overview" },
                { id: "settings", icon: "bi-sliders", label: "Settings" }
            ] }
        ],
        activeId: "overview",
        onNavigate: function(id) { router.push("/" + id); }
    });
</script>
```

See `components/navrail/README.md` for full documentation.

## HoverCard

Informational floating card primitive that replaces ad-hoc per-component tooltips with a Bootstrap-styled card (title, icon, badge, key/value properties, description, footer). `createHoverCard` returns a reusable handle; `attachHoverCard(anchor, getContent, { shared })` wires hover + focus events and lets a single DOM node back many anchors (critical for large graphs). Declarative `HoverCardContent` plus `HTMLElement`/`string` escape hatches. `textContent`-only for caller-supplied strings. Informational — `role="tooltip"`, `pointer-events: none`, no scrollbar; hard `maxHeight` with CSS `::after` fade mask. Dismisses on `Escape`, scroll, resize, native `contextmenu` event (yields to ContextMenu), custom `hovercard:yield` event, and anchor detachment. 250ms open / 100ms close by default. Touch-primary devices no-op. Z-index 1005. Adopted by GraphCanvas (ADR-125) — see `tooltipMode`, `renderNodeTooltip`, `renderEdgeTooltip` options.

| Asset | Path |
|-------|------|
| CSS | `dist/components/hovercard/hovercard.css` |
| JS | `dist/components/hovercard/hovercard.js` |
| Types | `dist/components/hovercard/hovercard.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables + `bg-*` badge variants). Bootstrap Icons CSS optional (for `bi-*` classes). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<link rel="stylesheet" href="dist/components/hovercard/hovercard.css">
<script src="dist/components/hovercard/hovercard.js"></script>
<script>
    var shared = createHoverCard();
    attachHoverCard(document.getElementById("user-row"),
        function() {
            return {
                title: "Jane Doe",
                subtitle: "admin",
                icon: "bi-person-circle",
                iconColor: "#2563eb",
                badge: { text: "active", variant: "success" },
                properties: [{ key: "email", value: "jane@example.com" }],
                description: "Primary admin for the tenant."
            };
        },
        { shared: shared });
</script>
```

See `components/hovercard/README.md` for full documentation.

## BannerBar

A fixed-to-top viewport banner for announcing significant events such as service status updates, critical issues, maintenance windows, and success confirmations. Supports four severity presets (info, warning, critical, success), optional title, icon, action link/button, auto-dismiss timer, and full colour overrides. Only one banner is visible at a time; showing a new one replaces the previous. Sets a `--bannerbar-height` CSS custom property on `<html>` for layout offset.

| Asset | Path |
|-------|------|
| CSS | `dist/components/bannerbar/bannerbar.css` |
| JS | `dist/components/bannerbar/bannerbar.js` |
| Types | `dist/components/bannerbar/bannerbar.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/bannerbar/bannerbar.js"></script>
<script>
    var banner = createBannerBar({
        message: "Scheduled maintenance tonight at 02:00 UTC.",
        variant: "warning",
        actionLabel: "Details",
        actionHref: "/status"
    });
</script>
```

See `components/bannerbar/README.md` for full documentation.

## Toolbar

A programmable action bar component for grouping tools and actions into labelled regions. Inspired by the Microsoft Office Ribbon but adapted to the enterprise Bootstrap 5 aesthetic — single strip, no tabs. Supports docked/floating positioning with drag-to-dock snapping, horizontal/vertical orientation, regions with dividers, standard/toggle/split/gallery tool types, embedded input controls (text input, dropdown, checkbox, toggle switch, number spinner, color picker), Priority+ overflow, Office-style KeyTip badges, layout persistence, resize handle, and full WAI-ARIA keyboard accessibility.

| Asset | Path |
|-------|------|
| CSS | `dist/components/toolbar/toolbar.css` |
| JS | `dist/components/toolbar/toolbar.js` |
| Types | `dist/components/toolbar/toolbar.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS, Bootstrap JS (optional, for tooltips). Does **not** require a JavaScript framework.

**Usage (script tag):**

```html
<script src="dist/components/toolbar/toolbar.js"></script>
<script>
    var toolbar = createToolbar({
        label: "Document formatting",
        regions: [
            {
                id: "formatting",
                title: "Formatting",
                items: [
                    { id: "bold", icon: "bi-type-bold", tooltip: "Bold", toggle: true },
                    { id: "italic", icon: "bi-type-italic", tooltip: "Italic", toggle: true },
                    { type: "separator" },
                    { id: "align-left", icon: "bi-text-left", tooltip: "Align left" }
                ]
            }
        ]
    });
</script>
```

See `components/toolbar/README.md` for full documentation.

## Gauge

A visual measure component modeled after the ASN.1 Gauge type. Displays a value on a scale with configurable colour thresholds. Supports three shapes (tile, ring, bar) and two modes (value for numeric metrics, time for countdown). Features auto-tick countdown, over-limit/overdue states, fluid or explicit sizing, custom formatting, and full ARIA accessibility.

| Asset | Path |
|-------|------|
| CSS | `dist/components/gauge/gauge.css` |
| JS | `dist/components/gauge/gauge.js` |
| Types | `dist/components/gauge/gauge.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="dist/components/gauge/gauge.js"></script>
<script>
    var storage = createTileGauge({
        value: 50,
        max: 100,
        unit: "GiB",
        title: "Storage"
    }, "container-id");
</script>
```

See `components/gauge/README.md` for full documentation.

## Conversation

A turn-by-turn AI chat UI component with rich text rendering via Vditor, streaming token-by-token responses, session management, feedback (thumbs up/down with optional written comments), clipboard copy in Markdown/HTML/plaintext, inline error display with expandable details, message buffer eviction, and size variants. Callback-driven — makes no network requests.

| Asset | Path |
|-------|------|
| CSS | `dist/components/conversation/conversation.css` |
| JS | `dist/components/conversation/conversation.js` |
| Types | `dist/components/conversation/conversation.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS, [Vditor](https://github.com/Vanessa219/vditor) >= 3.8.13 (CDN), [DOMPurify](https://github.com/cure53/DOMPurify) (**served by this origin**
at 3.4.16 with a published hash, recommended). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<link rel="stylesheet" href="https://static.knobby.io/lib/vditor-3.11.3/dist/index.css">
<script src="https://static.knobby.io/lib/vditor-3.11.3/dist/index.min.js"
        integrity="sha384-U3uDjFUho9lrnd+wrLXACkBco76jHQMUhA7EHToKb+1UUi/oC5DYDX07uT/P5ecn"
        crossorigin="anonymous"></script>
<script src="https://static.knobby.io/lib/dompurify-3.5.1.js"
        integrity="sha384-0wW2WsM7JTc/TTsxe+kNSzU+dvZH64ADzDeTAofsegjyZ0zHFqR13c2PNlRYidAV"
        crossorigin="anonymous"></script>
<script src="dist/components/conversation/conversation.js"></script>
<script>
    var chat = createConversation({
        title: "Support Agent",
        onSendMessage: function(message, session) {
            // call your backend, then:
            chat.addAssistantMessage("Response text with **markdown**.");
        }
    }, "container-id");
</script>
```

## Timeline

A horizontal event timeline for visualising point events (pins at a moment) and span events (blocks with start→end) on a time axis. Supports row packing, grouping, collapsible groups with presence bands, selection/click callbacks, viewport visibility detection, now marker, size variants, and container query responsiveness.

| Asset | Path |
|-------|------|
| CSS | `dist/components/timeline/timeline.css` |
| JS | `dist/components/timeline/timeline.js` |
| Types | `dist/components/timeline/timeline.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS, and `dist/components/gesturerecognizer/gesturerecognizer.js`. `createTimeline` throws without GestureRecognizer.

**Usage (script tag):**

```html
<script src="dist/components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="dist/components/timeline/timeline.js"></script>
<script>
    var tl = createTimeline({
        containerId: "timeline-container",
        start: new Date("2026-02-12T00:00:00"),
        end: new Date("2026-02-13T00:00:00"),
        items: [
            { id: "s1", type: "span", start: new Date("2026-02-12T09:00:00"), end: new Date("2026-02-12T12:00:00"), label: "Build" },
            { id: "p1", type: "point", start: new Date("2026-02-12T14:00:00"), label: "Deploy", color: "#e03131" }
        ],
        onItemClick: function(item) { console.log("Clicked:", item.label); }
    });
</script>
```

**Usage (ES module):**

```js
import { createConversation } from "./dist/components/conversation/conversation.js";

const chat = createConversation({
    title: "Support Agent",
    onSendMessage: (msg, session) => callMyAPI(msg),
}, "container-id");
```

See `components/conversation/README.md` for full documentation.

## TabbedPanel

A dockable, collapsible, resizable tabbed panel component for grouping related content into tabs. Supports docking to top/bottom viewport edges, free-positioned floating with drag-based positioning, collapsing to a 32px strip, resizing via drag handles, configurable tab bar position (top/left/bottom/right), dynamic tab management, and drag-to-dock with visual drop zones. Complementary to the Sidebar component.

| Asset | Path |
|-------|------|
| CSS | `dist/components/tabbedpanel/tabbedpanel.css` |
| JS | `dist/components/tabbedpanel/tabbedpanel.js` |
| Types | `dist/components/tabbedpanel/tabbedpanel.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/tabbedpanel/tabbedpanel.js"></script>
<script>
    var panel = createTabbedPanel({
        tabs: [
            { id: "terminal", title: "Terminal", icon: "bi-terminal" },
            { id: "output", title: "Output", icon: "bi-journal-text" }
        ],
        dockPosition: "bottom",
        height: 250,
        onTabSelect: function(tabId) { console.log("Selected:", tabId); }
    });
</script>
```

**Usage (ES module):**

```js
import { createTabbedPanel } from "./dist/components/tabbedpanel/tabbedpanel.js";

const panel = createTabbedPanel({
    tabs: [
        { id: "terminal", title: "Terminal", icon: "bi-terminal" },
        { id: "output", title: "Output", icon: "bi-journal-text" }
    ],
    dockPosition: "bottom",
    height: 250,
    onTabSelect: (tabId) => console.log("Selected:", tabId)
});
```

See `components/tabbedpanel/README.md` for full documentation.

## TreeView

A highly configurable, generic tree view component for representing multi-tree structured data. Supports lazy loading, multi-select (Ctrl+Click / Shift+Click), drag and drop (internal + cross-tree + external), context menu, inline rename (F2), search with mark highlighting, starred/favourites group, sort modes, extensible node types with badges, toolbar actions, and full WAI-ARIA tree pattern keyboard navigation.

| Asset | Path |
|-------|------|
| CSS | `dist/components/treeview/treeview.css` |
| JS | `dist/components/treeview/treeview.js` |
| Types | `dist/components/treeview/treeview.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/treeview/treeview.js"></script>
<script>
    var tree = createTreeView({
        containerId: "my-tree",
        roots: [
            { id: "1", label: "Documents", kind: "folder", children: [
                { id: "2", label: "Report.pdf", kind: "file" }
            ]}
        ],
        nodeTypes: {
            folder: { kind: "folder", icon: "bi-folder", isParent: true },
            file: { kind: "file", icon: "bi-file-earmark" }
        },
        onSelect: function(node, selected) { console.log(node.label, selected); }
    });
</script>
```

**Usage (ES module):**

```js
import { createTreeView } from "./dist/components/treeview/treeview.js";

const tree = createTreeView({
    containerId: "my-tree",
    roots: [
        { id: "1", label: "Documents", kind: "folder", children: [
            { id: "2", label: "Report.pdf", kind: "file" }
        ]}
    ],
    nodeTypes: {
        folder: { kind: "folder", icon: "bi-folder", isParent: true },
        file: { kind: "file", icon: "bi-file-earmark" }
    },
    onSelect: (node, selected) => console.log(node.label, selected)
});
```

See `components/treeview/README.md` for full documentation.

## TreeGrid

An enterprise tree-grid hybrid component combining a hierarchical tree in column 1 with tabular data in remaining columns. Features inline cell editing (text, number, select, date), column resize/reorder/sort, row selection, keyboard navigation (2D cell-level WAI-ARIA treegrid), virtual scrolling, summary/aggregate rows, drag-and-drop, context menu, and row striping.

| Asset | Path |
|-------|------|
| CSS | `dist/components/treegrid/treegrid.css` |
| JS | `dist/components/treegrid/treegrid.js` |
| Types | `dist/components/treegrid/treegrid.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/treegrid/treegrid.js"></script>
<script>
    var grid = createTreeGrid({
        containerId: "my-grid",
        columns: [
            { id: "name", label: "Name", width: 200 },
            { id: "size", label: "Size", width: 100, type: "number" },
            { id: "modified", label: "Modified", width: 150, type: "date" }
        ],
        roots: [
            { id: "1", name: "Documents", size: 1024, kind: "folder", children: [
                { id: "2", name: "Report.pdf", size: 512, modified: new Date(), kind: "file" }
            ]}
        ],
        onCellEdit: function(node, columnId, value) { console.log("Edited:", node.id, columnId, value); }
    });
</script>
```

**Usage (ES module):**

```js
import { createTreeGrid } from "./dist/components/treegrid/treegrid.js";

const grid = createTreeGrid({
    containerId: "my-grid",
    columns: [
        { id: "name", label: "Name", width: 200 },
        { id: "size", label: "Size", width: 100, type: "number" },
        { id: "modified", label: "Modified", width: 150, type: "date" }
    ],
    roots: [
        { id: "1", name: "Documents", size: 1024, kind: "folder", children: [
            { id: "2", name: "Report.pdf", size: 512, modified: new Date(), kind: "file" }
        ]}
    ],
    onCellEdit: (node, columnId, value) => console.log("Edited:", node.id, columnId, value)
});
```

See `components/treegrid/README.md` for full documentation.

## DockLayout

A CSS Grid-based layout coordinator that arranges Toolbar, Sidebar, TabbedPanel, StatusBar, and content into a 5-zone application shell. Inspired by Java Swing's `BorderLayout` — child components are automatically positioned and resized without manual pixel-positioning. Auto-sets `contained: true` on child components.

| Asset | Path |
|-------|------|
| CSS | `dist/components/docklayout/docklayout.css` |
| JS | `dist/components/docklayout/docklayout.js` |
| Types | `dist/components/docklayout/docklayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Component CSS/JS for each slot component used (Toolbar, Sidebar, TabbedPanel, StatusBar). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/toolbar/toolbar.js"></script>
<script src="dist/components/sidebar/sidebar.js"></script>
<script src="dist/components/statusbar/statusbar.js"></script>
<script src="dist/components/docklayout/docklayout.js"></script>
<script>
    var layout = createDockLayout({
        toolbar: createToolbar({ label: "My App", mode: "docked", dockPosition: "top", regions: [] }),
        leftSidebar: createSidebar({ title: "Explorer", dockPosition: "left", width: 260 }),
        statusBar: createStatusBar({ size: "sm", regions: [{ id: "status", label: "Ready" }] }),
        content: document.getElementById("my-content")
    });
</script>
```

See `components/docklayout/README.md` for full documentation.

## LogConsole

A reusable in-app logging console for displaying high-level user actions and system events. Supports 5 log levels (debug, info, warn, error, fatal) with per-level colour configuration, level filtering, dark/light themes, `requestAnimationFrame`-batched rendering, FIFO eviction, Clear and Export actions.

| Asset | Path |
|-------|------|
| CSS | `dist/components/logconsole/logconsole.css` |
| JS | `dist/components/logconsole/logconsole.js` |
| Types | `dist/components/logconsole/logconsole.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="dist/components/logconsole/logconsole.js"></script>
<script>
    var log = createLogConsole({ theme: "dark", contained: true, height: "100%" });
    document.getElementById("container").appendChild(log.getElement());
    log.info("Application started");
</script>
```

See `components/logconsole/README.md` for full documentation.

## MaskedEntry

A masked input for sensitive non-password data — API keys, tokens, SSNs, connection strings. Provides a show/hide toggle, copy-to-clipboard, and two masking strategies (native browser or custom character replacement).

| Asset | Path |
|-------|------|
| CSS | `dist/components/maskedentry/maskedentry.css` |
| JS | `dist/components/maskedentry/maskedentry.js` |
| Types | `dist/components/maskedentry/maskedentry.d.ts` |

**Requires:** Bootstrap CSS (input-group, form-control, btn), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/maskedentry/maskedentry.js"></script>
<script>
    var entry = createMaskedEntry("container-id", {
        value: "sk-abc123def456ghi789",
        label: "API Key",
        readonly: true,
        onCopy: function() { console.log("Copied"); }
    });
</script>
```

See `components/maskedentry/README.md` for full documentation.

## SplitLayout

A split layout container that divides available space into two or more panes separated by draggable dividers. Supports horizontal/vertical orientation, pane collapsing, nested layouts, divider style variants (line, dots, handle), and state persistence via localStorage.

| Asset | Path |
|-------|------|
| CSS | `dist/components/splitlayout/splitlayout.css` |
| JS | `dist/components/splitlayout/splitlayout.js` |
| Types | `dist/components/splitlayout/splitlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="dist/components/splitlayout/splitlayout.js"></script>
<script>
    var layout = createSplitLayout({
        orientation: "horizontal",
        panes: [
            { id: "left", initialSize: "30%", minSize: 200, collapsible: true },
            { id: "center", initialSize: "1fr" },
            { id: "right", initialSize: 300, collapsible: true }
        ]
    }, "my-container");

    layout.getPaneElement("left").textContent = "Left pane";
</script>
```

**Usage (ES module):**

```js
import { createSplitLayout } from "./dist/components/splitlayout/splitlayout.js";

const layout = createSplitLayout({
    orientation: "horizontal",
    panes: [
        { id: "sidebar", initialSize: 250, collapsible: true },
        { id: "editor", initialSize: "1fr", minSize: 300 }
    ],
    persistKey: "editor-layout"
}, "app-container");
```

See `components/splitlayout/README.md` for full documentation.

## ColorPicker

A canvas-based colour selection control with saturation/brightness gradient, vertical hue strip, optional opacity slider, hex/RGB/HSL format tabs, text inputs, and configurable preset swatches. Operates in popup or inline mode.

| Asset | Path |
|-------|------|
| CSS | `dist/components/colorpicker/colorpicker.css` |
| JS | `dist/components/colorpicker/colorpicker.js` |
| Types | `dist/components/colorpicker/colorpicker.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS. No external colour libraries.

**Usage (script tag):**

```html
<script src="dist/components/colorpicker/colorpicker.js"></script>
<script>
    var picker = createColorPicker("container-id", {
        value: "#FF5733",
        showOpacity: true,
        swatches: ["#EF4444", "#F59E0B", "#10B981", "#3B82F6"],
        onChange: function(color) { console.log("Selected:", color); }
    });
</script>
```

**Usage (ES module):**

```js
import { createColorPicker } from "./dist/components/colorpicker/colorpicker.js";

const picker = createColorPicker("container-id", {
    value: "#3B82F6",
    inline: true,
    format: "hsl",
    onChange: (color) => console.log("Selected:", color)
});
```

See `components/colorpicker/README.md` for full documentation.

## EmptyState

A centered placeholder component shown when a view, list, table, or container has no data. Presents a large icon (or custom illustration), heading, optional description, primary CTA button, and secondary link. Supports size variants and compact mode.

| Asset | Path |
|-------|------|
| CSS | `dist/components/emptystate/emptystate.css` |
| JS | `dist/components/emptystate/emptystate.js` |
| Types | `dist/components/emptystate/emptystate.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables and `.btn-*` classes), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/emptystate/emptystate.js"></script>
<script>
    var empty = createEmptyState("container-id", {
        heading: "No projects found",
        description: "Create your first project to get started.",
        actionLabel: "Create Project",
        actionIcon: "bi-plus-lg",
        onAction: function() { console.log("Create clicked"); }
    });
</script>
```

See `components/emptystate/README.md` for full documentation.

## SkeletonLoader

Animated placeholder component that mimics content layout during loading. CSS shimmer animation with six presets: text, avatar, card, table, paragraph, and custom. Supports reduced motion.

| Asset | Path |
|-------|------|
| CSS | `dist/components/skeletonloader/skeletonloader.css` |
| JS | `dist/components/skeletonloader/skeletonloader.js` |
| Types | `dist/components/skeletonloader/skeletonloader.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="dist/components/skeletonloader/skeletonloader.js"></script>
<script>
    var skeleton = createSkeletonLoader({ preset: "card" }, "container-id");
    // When data loads:
    skeleton.destroy();
</script>
```

See `components/skeletonloader/README.md` for full documentation.

## Toast

A transient, non-blocking notification system with stacking, auto-dismiss, progress bar, and action support. Singleton container at configurable viewport corners, z-index 1070. Four severity variants.

| Asset | Path |
|-------|------|
| CSS | `dist/components/toast/toast.css` |
| JS | `dist/components/toast/toast.js` |
| Types | `dist/components/toast/toast.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables and `.btn-*` classes), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/toast/toast.js"></script>
<script>
    showSuccessToast("Changes saved successfully", "Saved");
    showToast({
        message: "Item deleted",
        variant: "warning",
        actionLabel: "Undo",
        onAction: function() { console.log("Undo"); }
    });
</script>
```

See `components/toast/README.md` for full documentation.

## MultiselectCombo

A multi-select combo box with chips, checkboxes, filtering, grouping, Select All, and configurable display modes. Supports chip or count badge display, maximum selections limit, item grouping with headers, and three size variants.

| Asset | Path |
|-------|------|
| CSS | `dist/components/multiselectcombo/multiselectcombo.css` |
| JS | `dist/components/multiselectcombo/multiselectcombo.js` |
| Types | `dist/components/multiselectcombo/multiselectcombo.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/multiselectcombo/multiselectcombo.js"></script>
<script>
    var combo = createMultiselectCombo({
        items: [
            { value: "a", label: "Apple" },
            { value: "b", label: "Banana" },
            { value: "c", label: "Cherry" }
        ],
        placeholder: "Pick fruits...",
        onChange: function(values) { console.log("Selected:", values); }
    }, "my-container");
</script>
```

**Usage (ES module):**

```js
import { createMultiselectCombo } from "./dist/components/multiselectcombo/multiselectcombo.js";

const combo = createMultiselectCombo({
    items: [
        { value: "a", label: "Apple" },
        { value: "b", label: "Banana" },
        { value: "c", label: "Cherry" }
    ],
    onChange: (values) => console.log("Selected:", values)
}, "my-container");
```

See `components/multiselectcombo/README.md` for full documentation.

## DataGrid

High-performance flat data table with sorting, filtering, pagination, column resize, row selection, inline editing, virtual scrolling, footer aggregation, and CSV export. Supports single/multi/checkbox selection, text/select/number-range/date-range filters, dense mode, row striping, pinned columns, and column reorder.

| Asset | Path |
|-------|------|
| CSS | `dist/components/datagrid/datagrid.css` |
| JS | `dist/components/datagrid/datagrid.js` |
| Types | `dist/components/datagrid/datagrid.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/datagrid/datagrid.js"></script>
<script>
    var grid = createDataGrid({
        columns: [
            { id: "name", label: "Name", sortable: true, filterable: true },
            { id: "status", label: "Status", filterType: "select",
              filterOptions: [{ value: "active", label: "Active" }] },
            { id: "amount", label: "Amount", align: "right", aggregate: "sum" }
        ],
        rows: [
            { id: "1", data: { name: "Acme Corp", status: "active", amount: 1234 } }
        ],
        selectable: "checkbox",
        showFooter: true
    }, "my-container");
</script>
```

**Usage (ES module):**

```js
import { createDataGrid } from "./dist/components/datagrid/datagrid.js";

const grid = createDataGrid({
    columns: [
        { id: "name", label: "Name", sortable: true },
        { id: "amount", label: "Amount", aggregate: "sum" }
    ],
    rows: [{ id: "1", data: { name: "Acme", amount: 100 } }],
    showFooter: true
}, "my-container");
```

See `components/datagrid/README.md` for full documentation.

## CodeEditor

Bootstrap 5-themed code editor wrapping CodeMirror 6 with syntax highlighting, toolbar, diagnostics, and graceful textarea fallback. Features language selector, undo/redo, word wrap, copy-to-clipboard, format, save (Ctrl+S), light/dark themes, read-only mode, auto-grow, and disabled state.

| Asset | Path |
|-------|------|
| CSS | `dist/components/codeeditor/codeeditor.css` |
| JS | `dist/components/codeeditor/codeeditor.js` |
| Types | `dist/components/codeeditor/codeeditor.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. **Optional:** CodeMirror 6 (CDN or bundled) for rich editing mode.

**Usage (script tag):**

```html
<script src="dist/components/codeeditor/codeeditor.js"></script>
<script>
    var editor = createCodeEditor("my-container", {
        value: "function hello() {\n    return 'world';\n}",
        language: "javascript",
        onSave: function(val) { console.log("Saved:", val); }
    });
</script>
```

**Usage (ES module):**

```js
import { createCodeEditor } from "./dist/components/codeeditor/codeeditor.js";

const editor = createCodeEditor("my-container", {
    value: '{"key": "value"}',
    language: "json",
    theme: "dark",
    readOnly: true
});
```

See `components/codeeditor/README.md` for full documentation.

## Tagger

Combined freeform and controlled-vocabulary tag input with autocomplete, colored chips, taxonomy categories, and validation. Supports taxonomy-based and freeform tags, category badges, three color modes (category/hash/none), per-category limits, duplicate handling, paste splitting, keyboard navigation, and ARIA combobox/listbox pattern.

| Asset | Path |
|-------|------|
| CSS | `dist/components/tagger/tagger.css` |
| JS | `dist/components/tagger/tagger.js` |
| Types | `dist/components/tagger/tagger.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/tagger/tagger.js"></script>
<script>
    var tagger = createTagger("my-container", {
        taxonomy: [
            { id: "priority", label: "Priority", color: "#c92a2a", values: ["High", "Medium", "Low"] }
        ],
        allowFreeform: true,
        onAdd: function(tag) { console.log("Added:", tag); }
    });
</script>
```

**Usage (ES module):**

```js
import { createTagger } from "./dist/components/tagger/tagger.js";

const tagger = createTagger("my-container", {
    taxonomy: [
        { id: "type", label: "Type", color: "#1c7ed6", values: ["Bug", "Feature", "Enhancement"] }
    ],
    colorMode: "category",
    maxTags: 10
});
```

See `components/tagger/README.md` for full documentation.

## FacetSearch

Facet-aware search bar combining free-text search with structured `key:value` query facets. Parsed facets render as removable inline chips with context-sensitive autocomplete for facet keys and values. Supports operators (`:`, `!:`, `>`, `<`, `>=`, `<=`), negation (`-key:value`), quoted values, async value loading, recent search history, and full ARIA combobox pattern.

| Asset | Path |
|-------|------|
| CSS | `dist/components/facetsearch/facetsearch.css` |
| JS | `dist/components/facetsearch/facetsearch.js` |
| Types | `dist/components/facetsearch/facetsearch.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/facetsearch/facetsearch.js"></script>
<script>
    var search = createFacetSearch("my-container", {
        facets: [
            { key: "status", label: "Status", valueType: "enum",
              values: ["open", "closed", "pending"] }
        ],
        onSearch: function(q) { console.log(q.facets, q.text); }
    });
</script>
```

**Usage (ES module):**

```js
import { createFacetSearch } from "./dist/components/facetsearch/facetsearch.js";

const search = createFacetSearch("my-container", {
    facets: [{ key: "status", label: "Status", valueType: "enum", values: ["open", "closed"] }],
    showHistory: true
});
```

See `components/facetsearch/README.md` for full documentation.

## FileExplorer

Two-pane file navigation component with a folder tree sidebar, breadcrumb navigation, three view modes (grid, list, detail), multi-selection, context menu, inline rename, sortable columns, and callback-driven file operations.

| Asset | Path |
|-------|------|
| CSS | `dist/components/fileexplorer/fileexplorer.css` |
| JS | `dist/components/fileexplorer/fileexplorer.js` |
| Types | `dist/components/fileexplorer/fileexplorer.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/fileexplorer/fileexplorer.js"></script>
<script>
    var explorer = createFileExplorer("my-container", {
        roots: [
            {
                id: "root", name: "Documents", type: "folder",
                children: [
                    { id: "f1", name: "Report.pdf", type: "file", size: 245000 },
                    { id: "f2", name: "Budget.xlsx", type: "file", size: 89000 }
                ]
            }
        ],
        viewMode: "detail",
        onOpen: function(file) { console.log("Open:", file.name); },
        onNavigate: function(folder) { console.log("Navigate:", folder.name); }
    });
</script>
```

**Usage (ES module):**

```js
import { createFileExplorer } from "./dist/components/fileexplorer/fileexplorer.js";

const explorer = createFileExplorer("my-container", {
    roots: [{ id: "root", name: "Docs", type: "folder", children: [] }],
    onOpen: (file) => console.log("Open:", file.name)
});
```

See `components/fileexplorer/README.md` for full documentation.

## CommentOverlay

Transparent overlay system for anchoring comment pins to DOM elements, enabling inline annotation with threaded discussions, @mentions, resolve/unresolve, drag-to-reposition, and visual SVG connector lines.

| Asset | Path |
|-------|------|
| CSS | `dist/components/commentoverlay/commentoverlay.css` |
| JS | `dist/components/commentoverlay/commentoverlay.js` |
| Types | `dist/components/commentoverlay/commentoverlay.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/commentoverlay/commentoverlay.js"></script>
<script>
    var overlay = createCommentOverlay("my-container", {
        currentUser: { id: "u1", name: "Alice Chen" },
        mentionUsers: [
            { id: "u1", name: "Alice Chen" },
            { id: "u2", name: "Bob Smith" }
        ],
        onCommentCreate: function(threadId, comment) {
            console.log("New comment:", comment.text);
        }
    });
    overlay.enterPlacementMode(); // click to place a pin
</script>
```

**Usage (ES module):**

```js
import { createCommentOverlay } from "./dist/components/commentoverlay/commentoverlay.js";

const overlay = createCommentOverlay("my-container", {
    currentUser: { id: "u1", name: "Alice" },
    mentionUsers: [{ id: "u1", name: "Alice" }]
});
```

See `components/commentoverlay/README.md` for full documentation.

---

## ReasoningAccordion

Collapsible accordion for displaying AI chain-of-thought reasoning steps with status indicators, shimmer animation, timing metadata, confidence bars, and Vditor markdown rendering.

| Asset | Path |
|-------|------|
| CSS | `dist/components/reasoningaccordion/reasoningaccordion.css` |
| JS | `dist/components/reasoningaccordion/reasoningaccordion.js` |
| Types | `dist/components/reasoningaccordion/reasoningaccordion.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.
**Optional:** Vditor (markdown rendering), DOMPurify (sanitisation).

**Usage (script tag):**

```html
<script src="dist/components/reasoningaccordion/reasoningaccordion.js"></script>
<script>
    var acc = createReasoningAccordion("my-container", {
        title: "Reasoning",
        steps: [
            { id: "s1", title: "Parsing input", status: "complete", duration: 820 },
            { id: "s2", title: "Querying sources", status: "thinking" }
        ]
    });
</script>
```

**Usage (ES module):**

```js
import { createReasoningAccordion } from "./dist/components/reasoningaccordion/reasoningaccordion.js";

const acc = createReasoningAccordion("my-container", {
    title: "AI Reasoning",
    autoExpandActive: true,
    autoCollapseCompleted: true
});
acc.addStep({ id: "s1", title: "Parsing query", status: "thinking" });
```

See `components/reasoningaccordion/README.md` for full documentation.

---

## CommandPalette

Keyboard-first Ctrl+K omnibar for searching and executing registered commands with fuzzy matching, category grouping, recent history (localStorage), match highlighting, and singleton pattern.

| Asset | Path |
|-------|------|
| CSS | `dist/components/commandpalette/commandpalette.css` |
| JS | `dist/components/commandpalette/commandpalette.js` |
| Types | `dist/components/commandpalette/commandpalette.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/commandpalette/commandpalette.js"></script>
<script>
    CommandPalette.configure({
        commands: [
            { id: "save", label: "Save", icon: "bi-save", category: "Actions", shortcut: "Ctrl+S", action: function() { console.log("Saved!"); } }
        ]
    });
    // Press Ctrl+K to open
</script>
```

**Usage (ES module):**

```js
import { CommandPalette, registerCommand } from "./dist/components/commandpalette/commandpalette.js";

registerCommand({ id: "settings", label: "Open Settings", icon: "bi-gear", action: () => openSettings() });
```

See `components/commandpalette/README.md` for full documentation.

## PromptTemplateManager

Two-pane CRUD interface for managing prompt templates with `{{variable}}` extraction, preview, tags, categories, and import/export. Uses an inline split layout with draggable divider.

| Asset | Path |
|-------|------|
| CSS | `dist/components/prompttemplatemanager/prompttemplatemanager.css` |
| JS | `dist/components/prompttemplatemanager/prompttemplatemanager.js` |
| Types | `dist/components/prompttemplatemanager/prompttemplatemanager.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/prompttemplatemanager/prompttemplatemanager.js"></script>
<script>
    createPromptTemplateManager({
        templates: [
            { id: "tpl-1", name: "Support Reply", content: "Hello {{customer}}, regarding your {{issue}}..." }
        ],
        categories: ["Support", "Sales"],
        onSave: function(tpl) { return Promise.resolve(tpl); },
        onDelete: function(id) { return Promise.resolve(true); }
    }, "my-container");
</script>
```

See `components/prompttemplatemanager/README.md` for full documentation.

## TenantSwitcher

Multi-tenant workspace switcher with trigger button, searchable dropdown or modal mode, initials avatars with deterministic colours, member count, plan badges, and size variants (sm/default/lg).

| Asset | Path |
|-------|------|
| CSS | `dist/components/tenantswitcher/tenantswitcher.css` |
| JS | `dist/components/tenantswitcher/tenantswitcher.js` |
| Types | `dist/components/tenantswitcher/tenantswitcher.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/tenantswitcher/tenantswitcher.js"></script>
<script>
    var switcher = createTenantSwitcher({
        workspaces: [
            { id: "1", name: "Acme Corp", role: "Owner", plan: "Enterprise" }
        ],
        activeWorkspaceId: "1",
        mode: "dropdown",
        onSwitch: function(ws) { console.log("Switched:", ws.name); }
    }, "container-id");
</script>
```

See `components/tenantswitcher/README.md` for full documentation.

## ActivityFeed

Social-style activity feed with date grouping, avatars, event type icons, relative timestamps, infinite scroll via IntersectionObserver, compact mode, and real-time event insertion with entrance animation.

| Asset | Path |
|-------|------|
| CSS | `dist/components/activityfeed/activityfeed.css` |
| JS | `dist/components/activityfeed/activityfeed.js` |
| Types | `dist/components/activityfeed/activityfeed.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/activityfeed/activityfeed.js"></script>
<script>
    var feed = createActivityFeed({
        events: [
            { id: "1", actor: { id: "u1", name: "Jane" }, action: "commented on", target: "Task #1", timestamp: new Date(), eventType: "comment" }
        ],
        height: "400px",
        onEventClick: function(ev) { console.log("Clicked:", ev.id); }
    }, "container-id");
</script>
```

See `components/activityfeed/README.md` for full documentation.

## AuditLogViewer

Read-only filterable audit log viewer with severity badges, expandable detail rows, filter chips, client/server pagination, CSV/JSON export, auto-refresh, and keyboard navigation.

| Asset | Path |
|-------|------|
| CSS | `dist/components/auditlogviewer/auditlogviewer.css` |
| JS | `dist/components/auditlogviewer/auditlogviewer.js` |
| Types | `dist/components/auditlogviewer/auditlogviewer.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/auditlogviewer/auditlogviewer.js"></script>
<script>
    var viewer = createAuditLogViewer({
        entries: [
            { id: "1", timestamp: new Date(), actor: "admin", action: "user.login", resource: "Session #42", severity: "info" }
        ],
        pageSize: 25,
        height: "500px"
    }, "container-id");
</script>
```

See `components/auditlogviewer/README.md` for full documentation.

## PermissionMatrix

Interactive RBAC permission matrix with roles as columns and grouped permissions as rows. CSS Grid layout, tri-state checkboxes, inheritance resolution, bulk operations, search/filter with mark highlighting, change tracking, sticky headers, and JSON export.

| Asset | Path |
|-------|------|
| CSS | `dist/components/permissionmatrix/permissionmatrix.css` |
| JS | `dist/components/permissionmatrix/permissionmatrix.js` |
| Types | `dist/components/permissionmatrix/permissionmatrix.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/permissionmatrix/permissionmatrix.js"></script>
<script>
    var matrix = createPermissionMatrix({
        roles: [
            { id: "admin", name: "Admin" },
            { id: "editor", name: "Editor", inheritsFrom: "viewer" },
            { id: "viewer", name: "Viewer" }
        ],
        groups: [{
            id: "content", name: "Content",
            permissions: [{ id: "content.read", name: "Read" }, { id: "content.write", name: "Write" }]
        }],
        cells: [{ roleId: "admin", permissionId: "content.read", state: "granted" }],
        onChange: function(change) { console.log("Changed:", change); }
    }, "container-id");
</script>
```

See `components/permissionmatrix/README.md` for full documentation.

## GraphToolbar

Factory function that creates a preconfigured Toolbar instance for graph visualization applications (ADR-030). Assembles standard regions for undo/redo/delete, layout algorithm selection, zoom controls, grid snap/minimap toggles, export, and node search. Not a new component class — wraps the existing Toolbar component.

| Asset | Path |
|-------|------|
| CSS | `dist/components/graphtoolbar/graphtoolbar.css` |
| JS | `dist/components/graphtoolbar/graphtoolbar.js` |
| Types | `dist/components/graphtoolbar/graphtoolbar.d.ts` |

**Requires:** Toolbar component (CSS + JS), Bootstrap CSS, Bootstrap Icons CSS.

**Usage (script tag):**

```html
<script src="dist/components/toolbar/toolbar.js"></script>
<script src="dist/components/graphtoolbar/graphtoolbar.js"></script>
<script>
    var handle = createGraphToolbar({
        onUndo: function() { graph.undo(); },
        onZoomIn: function() {
            graph.zoomIn();
            // A percentage, and getZoomLevel() reports a scale factor.
            handle.setZoomLabel(graph.getZoomLevel() * 100);
        },
        onExport: function(fmt) { graph.export(fmt); }
    });
</script>
```

See `components/graphtoolbar/README.md` for full documentation.

## BoxLayout

A single-axis flex layout container that arranges children sequentially along one axis (horizontal or vertical) with configurable flex factors, alignment, and gap. Inspired by Java Swing BoxLayout, WPF StackPanel, and CSS Flexbox.

| Asset | Path |
|-------|------|
| CSS | `dist/components/boxlayout/boxlayout.css` |
| JS | `dist/components/boxlayout/boxlayout.js` |
| Types | `dist/components/boxlayout/boxlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/boxlayout/boxlayout.js"></script>
<script>
    var layout = createBoxLayout({
        direction: "horizontal",
        gap: 8,
        children: [
            { child: sidebarEl, flex: 0, minSize: 200 },
            { child: contentEl, flex: 1 }
        ]
    });
</script>
```

See `components/boxlayout/README.md` for full documentation.

## FlowLayout

A wrapping flex layout container that arranges children sequentially and wraps to the next line when the boundary is reached. Supports configurable gap, alignment, content distribution, and separate row/column gaps.

| Asset | Path |
|-------|------|
| CSS | `dist/components/flowlayout/flowlayout.css` |
| JS | `dist/components/flowlayout/flowlayout.js` |
| Types | `dist/components/flowlayout/flowlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/flowlayout/flowlayout.js"></script>
<script>
    var layout = createFlowLayout({
        direction: "horizontal",
        gap: 8,
        children: tagElements
    });
</script>
```

See `components/flowlayout/README.md` for full documentation.

## GridLayout

A uniform CSS Grid layout container where all cells are the same size. Supports fixed column count or auto-column mode that recalculates based on container width.

| Asset | Path |
|-------|------|
| CSS | `dist/components/gridlayout/gridlayout.css` |
| JS | `dist/components/gridlayout/gridlayout.js` |
| Types | `dist/components/gridlayout/gridlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/gridlayout/gridlayout.js"></script>
<script>
    var layout = createGridLayout({
        columns: 3,
        gap: 8,
        children: cardElements
    });
</script>
```

See `components/gridlayout/README.md` for full documentation.

## BorderLayout

A five-region CSS Grid layout container (North, South, East, West, Center). North and South span full width; East and West fill remaining height; Center takes all remaining space. Supports region collapsing and dynamic slot assignment.

| Asset | Path |
|-------|------|
| CSS | `dist/components/borderlayout/borderlayout.css` |
| JS | `dist/components/borderlayout/borderlayout.js` |
| Types | `dist/components/borderlayout/borderlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/borderlayout/borderlayout.js"></script>
<script>
    var layout = createBorderLayout({
        north: headerEl,
        west: navEl,
        center: contentEl,
        westWidth: "200px",
        gap: 1,
        height: "100vh",
        collapsible: ["west"]
    });
</script>
```

See `components/borderlayout/README.md` for full documentation.

## FlexGridLayout

An advanced CSS Grid layout with independently sized rows and columns. Supports mixed track sizes (px, fr, auto), cell spanning, named template areas, and per-cell alignment.

| Asset | Path |
|-------|------|
| CSS | `dist/components/flexgridlayout/flexgridlayout.css` |
| JS | `dist/components/flexgridlayout/flexgridlayout.js` |
| Types | `dist/components/flexgridlayout/flexgridlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/flexgridlayout/flexgridlayout.js"></script>
<script>
    var layout = createFlexGridLayout({
        columns: ["150px", "1fr"],
        rows: ["auto", "auto", "auto"],
        gap: 8,
        cells: [
            { child: labelEl, column: 0, row: 0 },
            { child: inputEl, column: 1, row: 0 }
        ]
    });
</script>
```

See `components/flexgridlayout/README.md` for full documentation.

## CardLayout

An indexed-stack layout container that stacks all children in the same space but displays only one at a time. Supports animated transitions (fade, slide-left, slide-up), lazy loading, and programmatic navigation via `next()`/`previous()`.

| Asset | Path |
|-------|------|
| CSS | `dist/components/cardlayout/cardlayout.css` |
| JS | `dist/components/cardlayout/cardlayout.js` |
| Types | `dist/components/cardlayout/cardlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/cardlayout/cardlayout.js"></script>
<script>
    var wizard = createCardLayout({
        activeKey: "step1",
        transition: "fade",
        cards: [
            { key: "step1", child: step1El },
            { key: "step2", child: step2El },
            { key: "step3", child: step3El }
        ]
    });
    wizard.next(); // advance to step2
</script>
```

See `components/cardlayout/README.md` for full documentation.

## LayerLayout

A z-stack layout container where all children are simultaneously visible, layered in z-order. Each child can be positioned using anchor offsets or alignment presets (9-point grid). Useful for overlays, floating elements, and badges.

| Asset | Path |
|-------|------|
| CSS | `dist/components/layerlayout/layerlayout.css` |
| JS | `dist/components/layerlayout/layerlayout.js` |
| Types | `dist/components/layerlayout/layerlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/layerlayout/layerlayout.js"></script>
<script>
    var layout = createLayerLayout({
        height: "400px",
        layers: [
            { child: contentEl, fill: true },
            { child: fabButton, anchor: { bottom: "16px", right: "16px" }, zIndex: 10 }
        ]
    });
</script>
```

See `components/layerlayout/README.md` for full documentation.

## AnchorLayout

A constraint-based layout container that positions children by declaring anchor relationships between child edges and container edges. Children stretch when both opposing edges are anchored, or float when only one edge is anchored.

| Asset | Path |
|-------|------|
| CSS | `dist/components/anchorlayout/anchorlayout.css` |
| JS | `dist/components/anchorlayout/anchorlayout.js` |
| Types | `dist/components/anchorlayout/anchorlayout.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/anchorlayout/anchorlayout.js"></script>
<script>
    var layout = createAnchorLayout({
        height: "100%",
        children: [
            { child: topBar, anchorTop: 0, anchorLeft: 0, anchorRight: 0, maxHeight: "40px" },
            { child: helpBtn, anchorBottom: "20px", anchorRight: "20px" },
            { child: centerEl, anchorCenterH: 0, anchorCenterV: 0 }
        ]
    });
</script>
```

See `components/anchorlayout/README.md` for full documentation.

## StatusBadge

Colour-coded status indicators with optional pulse animation. Supports semantic variants (success, warning, danger, info, neutral), dot/pill/outlined shapes, and three sizes.

| Asset | Path |
|-------|------|
| CSS | `dist/components/statusbadge/statusbadge.css` |
| JS | `dist/components/statusbadge/statusbadge.js` |
| Types | `dist/components/statusbadge/statusbadge.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/statusbadge/statusbadge.js"></script>
<script>
    var badge = createStatusBadge({
        status: "success",
        label: "Active",
        shape: "pill",
        pulse: true
    }, "badge-container");
</script>
```

See `components/statusbadge/README.md` for full documentation.

## ConfirmDialog

Promise-based confirmation modal with customisable title, message, confirm/cancel buttons, danger mode, and optional "don't ask again" checkbox.

| Asset | Path |
|-------|------|
| CSS | `dist/components/confirmdialog/confirmdialog.css` |
| JS | `dist/components/confirmdialog/confirmdialog.js` |
| Types | `dist/components/confirmdialog/confirmdialog.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/confirmdialog/confirmdialog.js"></script>
<script>
    showConfirmDialog({
        title: "Delete Item",
        message: "Are you sure you want to delete this item?",
        danger: true,
        confirmLabel: "Delete"
    }).then(function(confirmed) {
        console.log("Confirmed:", confirmed);
    });
</script>
```

See `components/confirmdialog/README.md` for full documentation.

## SearchBox

Debounced search input with suggestion dropdown, recent search history, keyboard navigation, and clear button.

| Asset | Path |
|-------|------|
| CSS | `dist/components/searchbox/searchbox.css` |
| JS | `dist/components/searchbox/searchbox.js` |
| Types | `dist/components/searchbox/searchbox.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/searchbox/searchbox.js"></script>
<script>
    var search = createSearchBox({
        placeholder: "Search...",
        onSearch: function(query) {
            console.log("Search:", query);
        }
    }, "search-container");
</script>
```

See `components/searchbox/README.md` for full documentation.

## UserMenu

Avatar-triggered dropdown menu for user account actions. Displays user avatar (image or initials fallback), name, role, and online status indicator.

| Asset | Path |
|-------|------|
| CSS | `dist/components/usermenu/usermenu.css` |
| JS | `dist/components/usermenu/usermenu.js` |
| Types | `dist/components/usermenu/usermenu.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/usermenu/usermenu.js"></script>
<script>
    var menu = createUserMenu("menu-container", {
        userName: "Jane Doe",
        avatarInitials: "JD",
        status: "online",
        menuItems: [
            { id: "profile", label: "Profile", icon: "bi bi-person" },
            { id: "signout", label: "Sign Out", danger: true }
        ],
        onItemClick: function(id) { console.log("Clicked:", id); }
    });
</script>
```

See `components/usermenu/README.md` for full documentation.

## FileUpload

Drag-and-drop file upload zone with progress bars, file validation (type, size, count), retry on failure, and optional download section.

| Asset | Path |
|-------|------|
| CSS | `dist/components/fileupload/fileupload.css` |
| JS | `dist/components/fileupload/fileupload.js` |
| Types | `dist/components/fileupload/fileupload.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/fileupload/fileupload.js"></script>
<script>
    var uploader = createFileUpload("upload-container", {
        accept: "image/*,.pdf",
        maxFileSize: 5 * 1024 * 1024,
        maxFiles: 5,
        onUpload: function(file, onProgress) {
            return new Promise(function(resolve) {
                setTimeout(function() { onProgress(1); resolve(); }, 1000);
            });
        }
    });
</script>
```

See `components/fileupload/README.md` for full documentation.

## AppLauncher

Grid-based application launcher with three view modes: dropdown (waffle icon trigger), modal (centered overlay with category tabs), and fullpage (inline with sidebar navigation). Supports search, favourites, recent apps, badges, and full 2D grid keyboard navigation.

| Asset | Path |
|-------|------|
| CSS | `dist/components/applauncher/applauncher.css` |
| JS | `dist/components/applauncher/applauncher.js` |
| Types | `dist/components/applauncher/applauncher.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/applauncher/applauncher.js"></script>
<script>
    var launcher = createAppLauncher({
        apps: [
            { id: "crm", name: "CRM", icon: "bi bi-people" },
            { id: "mail", name: "Mail", icon: "bi bi-envelope" },
            { id: "files", name: "Files", icon: "bi bi-folder" }
        ],
        activeAppId: "crm",
        onSelect: function(app) { console.log("Selected:", app.name); }
    }, "launcher-container");
</script>
```

See `components/applauncher/README.md` for full documentation.

## FormDialog

A modal dialog optimized for form-based workflows (create, edit, invite, assign). Supports single-page mode with collapsible sections and multi-column layout, wizard mode with step indicator and back/next navigation, a resizable sidebar panel, 12 field types, built-in validation, loading states, dirty-change warnings, and focus trapping.

| Asset | Path |
|-------|------|
| CSS | `dist/components/formdialog/formdialog.css` |
| JS | `dist/components/formdialog/formdialog.js` |
| Types | `dist/components/formdialog/formdialog.d.ts` |

**Requires:** Bootstrap CSS, Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="dist/components/formdialog/formdialog.js"></script>
<script>
    var dialog = createFormDialog({
        title: "Invite New User",
        size: "sm",
        submitLabel: "Send Invitation",
        fields: [
            { name: "email", label: "Email", type: "email", required: true },
            { name: "role", label: "Role", type: "select", required: true,
              options: [{ value: "MEMBER", label: "Member" }, { value: "ADMIN", label: "Admin" }] }
        ],
        onSubmit: async function(values) { console.log("Submitted:", values); }
    });
    dialog.show();
</script>
```

See `components/formdialog/README.md` for full documentation.

## Ribbon

Microsoft Office-style tabbed toolbar with adaptive groups, QAT, menu bar, backstage, KeyTips, and 13 control types.

| Asset | Path |
|-------|------|
| CSS | `components/ribbon/ribbon.css` |
| JS | `components/ribbon/ribbon.js` |
| Types | `components/ribbon/ribbon.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require Bootstrap JS.

**Usage (script tag):**

```html
<script src="components/ribbon/ribbon.js"></script>
<script>
    var ribbon = createRibbon({
        tabs: [
            {
                id: "home", label: "Home",
                groups: [
                    {
                        id: "clipboard", label: "Clipboard",
                        items: [
                            { id: "paste", type: "button", label: "Paste", icon: "bi-clipboard", size: "large" },
                            { id: "cut", type: "button", label: "Cut", icon: "bi-scissors" },
                            { id: "copy", type: "button", label: "Copy", icon: "bi-files" }
                        ]
                    }
                ]
            }
        ]
    }, "ribbon-container");
</script>
```

See `components/ribbon/README.md` for full documentation.

## SmartTextInput

Behavioral middleware engine (STIE) that attaches to text inputs and provides trigger-based inline references. Non-UI — host provides popover rendering and data sources. Supports PlainText and ContentEditable adapters, state machine trigger detection, token model with serialization, and popover coordination events.

| Asset | Path |
|-------|------|
| CSS | `components/smarttextinput/smarttextinput.css` |
| JS | `components/smarttextinput/smarttextinput.js` |
| Types | `components/smarttextinput/smarttextinput.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="components/smarttextinput/smarttextinput.js"></script>
<script>
    var engine = createSmartTextInput({
        triggers: [
            { char: "@", name: "mention" },
            { char: "#", name: "tag" }
        ]
    });
    engine.attach(document.getElementById("my-input"));
</script>
```

See `components/smarttextinput/README.md` for full documentation.

## Pill

Reusable inline pill element for mentions, issues, documents, tags, and other entity references. Rounded border-radius (9999px) is an explicit exception to the zero-radius theme (ADR-034). 6 colour presets, 3 sizes, dismissible/clickable modes, CSS custom properties for runtime override.

| Asset | Path |
|-------|------|
| CSS | `components/pill/pill.css` |
| JS | `components/pill/pill.js` |
| Types | `components/pill/pill.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons (for optional icon and dismiss button). Does **not** require Bootstrap JS.

**Quick start:**

```html
<link rel="stylesheet" href="components/pill/pill.css">
<script src="components/pill/pill.js"></script>
<script>
    var pill = createPill({ label: "@Alice", icon: "bi bi-person", color: "blue" });
    document.body.appendChild(pill.getElement());
</script>
```

See `components/pill/README.md` for full documentation.

## AuthCard

Canonical login-card surface (brand header, error alert, identity-provider buttons, divider, footer link) promoted from the knobby app so one source of truth drives both the app login and the Keycloak fallback login on auth.knobby.io. The class names and markup are a **frozen parity contract** (spec `specs/keycloak-theme-parity-requirements.md` R5): the Keycloak FreeMarker theme mirrors them verbatim, so any rename/restructure is a breaking change (see `CDN_CONTRACT.md`). All colors use runtime `--bs-*` tokens — dark-mode-ready wherever `custom.css` is loaded. `createAuthCard(containerOrId, options)` renders the canonical markup for app pages; server-rendered consumers link only the CSS. Excluded from the DynamicFormSwitcher field convention (workflow surface, ADR-134).

| Asset | Path |
|-------|------|
| CSS | `components/authcard/authcard.css` |
| JS | `components/authcard/authcard.js` |

**Requires:** Bootstrap CSS (`css/custom.css`). Does **not** require Bootstrap JS. Pair with `themeinit` for pre-paint theme selection.

**Quick start:**

```html
<link rel="stylesheet" href="components/authcard/authcard.css">
<script src="components/authcard/authcard.js"></script>
<div id="login-card"></div>
<script>
    var card = createAuthCard("login-card", {
        brandTitle: "knobby.io",
        heading: "Welcome back",
        providers: [{ id: "google", label: "Continue with Google" }]
    });
</script>
```

See `components/authcard/README.md` for full documentation.

## ThemeInit

Pre-paint theme initializer (~1.2 KB, dependency-free) that sets `data-bs-theme` on `<html>` before first paint. Resolution order: `knobby-theme` cookie (Domain `.knobby.io`, strict `light|dark|auto` validation) → same-origin `localStorage` → `prefers-color-scheme` → `light`. While the mode is `auto` (or unset) it tracks OS appearance changes live. External `<script src>` in `<head>` — CSP-clean, no inline script. Not a UI component: no factory, no CSS; it exists so app pages and the Keycloak FreeMarker theme share one theme-boot implementation (spec R2/R3).

| Asset | Path |
|-------|------|
| JS (canonical) | `js/theme-init.js` |
| JS (component path) | `components/themeinit/themeinit.js` — **internal, do not link** (DEBT-PAR-1) |

**Quick start:**

```html
<head>
    <link href="css/custom.css" rel="stylesheet">
    <script src="js/theme-init.js"></script>
</head>
```

See `components/themeinit/README.md` for full documentation.

## MarketingHero

Public-page introduction area — optional eyebrow, heading, supporting paragraph, up to two actions, and an optional media slot. Stacked, centered, and split layouts, with a configurable breakpoint at which the split collapses to one column.

**The CSS is the contract; the JS is a convenience.** A static page links the stylesheet, writes the documented markup, and loads no script. A canonical-structure test asserts the factory emits exactly that markup.

| Asset | Path |
|-------|------|
| CSS | `dist/components/marketinghero/marketinghero.css` |
| JS | `dist/components/marketinghero/marketinghero.js` |
| Types | `dist/components/marketinghero/marketinghero.d.ts` |

**Requires:** Bootstrap CSS (for `--theme-*` tokens and `.btn-*` classes). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="dist/components/marketinghero/marketinghero.js"></script>
<script>
    var hero = createMarketingHero("hero-host", {
        eyebrow: "New",
        title: "Ship enterprise UI faster",
        lede: "A compact Bootstrap 5 theme and component library.",
        layout: "split",
        primaryAction: { text: "Get started", href: "/signup" }
    });
</script>
```

**Note:** the eyebrow follows the heading in the DOM and is lifted above it with `order: -1`, keeping the heading first in document order (ADR-146, D4). See `components/marketinghero/README.md` before reformatting the markup.

## SiteFooter

Semantic public-site footer — organization details, grouped navigation, contact details, legal links, and optional build information, in one to four responsive columns. Each group is a `<nav>` named by its own heading through `aria-labelledby`.

**The CSS is the contract; the JS is a convenience**, as with MarketingHero.

| Asset | Path |
|-------|------|
| CSS | `dist/components/sitefooter/sitefooter.css` |
| JS | `dist/components/sitefooter/sitefooter.js` |
| Types | `dist/components/sitefooter/sitefooter.d.ts` |

**Requires:** Bootstrap CSS (for `--theme-*` tokens). Does **not** require Bootstrap JS or Bootstrap Icons.

**Usage (script tag):**

```html
<script src="dist/components/sitefooter/sitefooter.js"></script>
<script>
    var footer = createSiteFooter("footer-host", {
        organization: { name: "Outcrop Inc", description: "Enterprise software." },
        contact: { email: "hello@example.test" },
        groups: [
            { title: "Product", links: [{ text: "Overview", href: "/overview" }] }
        ],
        legal: { copyright: "© 2026 Outcrop Inc" },
        buildInfo: "2026.09.01 · a1b2c3d"
    });
</script>
```

**Note:** unvisited links are muted and visited links take the accent colour. That inverts the usual convention deliberately (ADR-146, D5; DEBT-WEB-2). See `components/sitefooter/README.md` before changing it.
