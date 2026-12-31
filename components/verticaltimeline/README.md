<!-- AGENT: Documentation for the VerticalTimeline component — entries along a vertical line for processes, histories, roadmaps and page stories. -->

# VerticalTimeline

An ordered list of entries along a vertical line, with a marker on the line for each entry. The same component shows a process ("01. Discover"), a dated history ("May 2021: Reached 5,000 customers"), a roadmap of done, current and upcoming steps, and a page story whose line fills as the reader scrolls.

Use **Timeline** for events placed by time on a horizontal axis, **ActivityFeed** for who did what and when, and **Stepper** for a wizard the user moves through.

## Features

- **Three layouts** — `gutter` (labels in a column left of the line), `single` (the line at the left edge) and `center` (entries alternate sides, with an image opposite)
- **Folds when narrow** — under 576 px of its own width, every layout becomes `single`, through a container query
- **Labels** — a `Date`, formatted for the locale, or any text
- **Markers** — a dot, the entry's number, or an icon class from any icon pack
- **States and tones** — `done`, `current` and `upcoming`, and success, warning, danger and info colors
- **Line fill** — by state up to the current entry, or as the reader scrolls, with entries fading in
- **Interactive entries** — the whole entry is one button, with the arrow keys, Home and End
- **Reduced motion** — no fade and no animated fill when the reader asks for less motion
- **Security** — all text is set with `textContent`; no `innerHTML`

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/verticaltimeline/verticaltimeline.css` |
| JS | `components/verticaltimeline/verticaltimeline.js` |
| Types | `components/verticaltimeline/verticaltimeline.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables). The stylesheet for an icon pack, when the markers are icons. Does **not** require Bootstrap JS.

## Quick Start

```html
<link rel="stylesheet" href="components/verticaltimeline/verticaltimeline.css">
<script src="components/verticaltimeline/verticaltimeline.js"></script>

<div id="history"></div>

<script>
    var timeline = createVerticalTimeline("history", {
        entries: [
            { id: "founded", label: new Date(2020, 4, 1), eyebrow: "The origin", title: "Founded" },
            { id: "customers", label: new Date(2021, 4, 1), title: "Reached 5,000 customers",
                body: "Teams in 30 countries plan their work with us." },
        ],
    });
</script>
```

A process that moves:

```javascript
var process = createVerticalTimeline("process", {
    layout: "center", marker: "number", progress: "status",
    entries: [
        { id: "discover", label: "01", title: "Discover" },
        { id: "design", label: "02", title: "Design" },
        { id: "deliver", label: "03", title: "Deliver" },
    ],
});
process.setCurrent("design");   // discover is done, deliver is upcoming
```

## Entries

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Required. Unique within the timeline |
| `title` | `string` | Required |
| `label` | `Date \| string` | A date is formatted with `dateFormat` and `locale`, in a `<time>` element |
| `eyebrow` | `string` | A short line above the title |
| `body` | `string` | Plain text below the title |
| `items` | `string[]` | A bullet list |
| `image` | `{ src, alt }` | In `center`, on the other side of the line. `alt` may be empty |
| `tags` | `string[]` | Small labels |
| `icon` | `string` | A full class, such as `bi bi-flag` or `fluent-ui-flag-16-regular`. Used when `marker` is `icon` |
| `state` | `"done" \| "current" \| "upcoming"` | At most one entry is current |
| `tone` | `"success" \| "warning" \| "danger" \| "info"` | Overrides the state's marker color |
| `content` | `HTMLElement` | Host only. Placed after the fields |
| `data` | `unknown` | Host only. Passed back in callbacks, never rendered |

The factory and the methods throw for a duplicate `id`, a missing `title`, a second `current` entry, an unknown `state` or `tone`, and an invalid `Date`.

## Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `entries` | `VerticalTimelineEntry[]` | `[]` | |
| `layout` | `"gutter" \| "single" \| "center"` | `"gutter"` | |
| `alternate` | `boolean` | `true` | `center` only. `false` keeps every entry on the right |
| `marker` | `"dot" \| "number" \| "icon"` | `"dot"` | |
| `progress` | `"none" \| "status" \| "scroll"` | `"none"` | See below |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | |
| `interactive` | `boolean` | `false` | Each entry becomes a button that sends `entryClick` |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | None | Makes each title a heading. Without it a title is a paragraph |
| `dateFormat` | `Intl.DateTimeFormatOptions` | `{ year: "numeric", month: "short", day: "numeric" }` | Host only |
| `locale` | `string` | The browser's | |
| `height` | `string` | None | A CSS length. The timeline scrolls inside itself |
| `scrollContainer` | `HTMLElement` | None | Host only. The element that scrolls, for `scroll` mode. Not with `height` |
| `ariaLabel` | `string` | `"Timeline"` | The list's accessible name |
| `cssClass` | `string` | None | |
| `onEntryClick` | `(entry) => void` | None | Needs `interactive` |
| `onActiveChange` | `(entry \| null) => void` | None | `scroll` mode only |

### Line fill

- `none` — the line below each `done` entry is filled.
- `status` — the line is also filled from the top to the `current` entry.
- `scroll` — the line is filled down to the reading line, the middle of the scrolling area. The scrolling area is the page, `scrollContainer`, or the timeline itself when `height` is set. The last entry whose marker is above the reading line is active: it gets `vtl-entry-active`, and `activeChange` fires. Entries fade in as they reach the window.

## Handle

| Method | What it does |
|---|---|
| `setEntries(entries)` | Replaces all entries |
| `appendEntries(entries)` | Adds entries at the end |
| `updateEntry(id, patch)` | Changes one entry's fields. The `id` cannot change |
| `setCurrent(id \| null)` | Makes the entry current, earlier entries done and later ones upcoming. `null` clears every state |
| `scrollToEntry(id)` | Scrolls so the entry's marker is on the reading line |
| `getEntries()` | A copy of the entries |
| `getActiveEntry()` | The active entry in `scroll` mode, or `null` |
| `getElement()` | The root element |
| `setData("entries", list)` | The surface contract's one slot |
| `on(channel, handler)` | `"entryClick"` or `"activeChange"`, each with `{ id, title }` or `null`. Returns the unsubscribe |
| `getState()` / `setState(state)` | `{ currentId }` |
| `destroy()` | Removes all DOM, listeners and observers. Idempotent |

The option callbacks get the stored entry, with `data` and `content`. The channels get `{ id, title }`, which is plain JSON. A callback runs before the channel handlers.

## Keyboard and accessibility

- The timeline is an `<ol>` named by `ariaLabel`, and each entry is a list item.
- The `current` entry has `aria-current="step"`. Each state adds hidden text: "Done", "Current step" or "Upcoming".
- Markers and the line are hidden from screen readers.
- With `interactive`, each title holds a button that covers the whole entry. The timeline is one Tab stop. Up and Down move between entries, Home and End go to the ends, and Enter and Space click. Links and controls in `content` stay clickable above the button.
- Without `interactive`, the timeline adds no Tab stops.

## Canvas annotations

With `height`, the timeline scrolls inside itself, in `.vtl-scroll`, which carries `data-dui-region="verticaltimeline:vtl-scroll"`. Canvas marks anchor to that name, so they survive changes to the structure around it.
