# VerticalTimeline

**Asked by:** the owner, 30 December 2026. The library has a horizontal Timeline that works well, but no vertical timelines for processes, dated histories, roadmaps and titled steps that read well while scrolling.
**References:** [Cruip vertical timelines](https://cruip-tutorials.vercel.app/vertical-timelines/) and [the Webflow process timeline](https://process-timeline-scrolling-animation.webflow.io/).
**Design chosen by the owner:** one new component, 30 December 2026, after the outline in two parts.
**Component:** `components/verticaltimeline`, new. It goes straight to main.

## 1. Summary

A vertical timeline is an ordered list of entries along a line, with a marker on the line for each entry. The same shape serves four uses:

- A **process**, such as "01. Discover", "02. Define", "03. Design". The label is text.
- A **journal or history**, such as "May 2021: Reached 5,000 customers". The label is a date.
- A **roadmap**, where entries are done, current or upcoming.
- A **page story**, where the line fills as the reader scrolls and entries fade in.

One component covers all four with a layout option, marker options and a state on each entry.

## 2. Decisions

1. **A new component, not a mode of Timeline.** Timeline places items by time on an axis that pans and zooms. A vertical timeline is an ordered list that scrolls. A vertical mode would complicate Timeline and put its users at risk.
2. **It serves app pages and public pages equally.** It sits quietly in panels and scroll containers. The scroll effects are opt-in.
3. **An entry has set fields plus an optional host element.** The fields keep it usable from JSON and from agents. The element is for anything the fields do not cover, such as a chart or buttons.
4. **The label is a date or any text.** The timeline does not need to be about time.
5. **ActivityFeed, Stepper and Timeline stay as they are.** ActivityFeed is for "who did what" logs. Stepper is for wizards that the user moves through. Timeline is for time on an axis.

## 3. Entries

```typescript
export type VerticalTimelineState = "done" | "current" | "upcoming";
export type VerticalTimelineTone = "success" | "warning" | "danger" | "info";

export interface VerticalTimelineEntry
{
    /** Unique within the timeline. */
    id: string;
    /** A date, formatted by dateFormat, or any text such as "01. Design". */
    label?: Date | string;
    /** A short line above the title. */
    eyebrow?: string;
    /** The entry's heading. */
    title: string;
    /** Plain text below the title. */
    body?: string;
    /** A bullet list below the body. */
    items?: string[];
    /** An image. In the center layout it sits on the side opposite the text. */
    image?: { src: string; alt: string };
    /** Small labels below the content. */
    tags?: string[];
    /** A full icon class from any pack, such as "bi bi-flag" or "fluent-ui-flag-16-regular". */
    icon?: string;
    /** The entry's place in a process or roadmap. */
    state?: VerticalTimelineState;
    /** A color for the marker that overrides the state's color. */
    tone?: VerticalTimelineTone;
    /** Host only. Any element, placed after the fields. */
    content?: HTMLElement;
    /** Host only. Passed back in events, never rendered. */
    data?: unknown;
}
```

- All text is set with `textContent`. Nothing is parsed as HTML.
- `icon` is used as the full class value. The component adds no prefix, so every icon pack works the same way.
- At most one entry can be `current`. Entries with a duplicate `id`, or a second `current` entry, make the factory or the method throw an error that names the entry.

## 4. Layouts

`layout` takes one of three values.

| Value | Line | Label | Content | Use |
|---|---|---|---|---|
| `gutter` (default) | Near the left | In a column left of the marker | Right of the marker | Journals and histories |
| `single` | At the left edge | Above the title, inside the content | Right of the marker | Panels and sidebars |
| `center` | In the middle | Above the title, inside the content | Alternates sides | Page stories and processes |

- In `center`, `alternate: false` keeps all content on the right. An entry's image sits on the other side of the line.
- When the component's own width is under 576 px, every layout folds to `single`. This uses a container query, so the fold follows the component's width, not the window's.

## 5. Markers and states

`marker` takes one of three values.

- `dot` (default): a small circle.
- `number`: the entry's position, starting at 1.
- `icon`: the entry's `icon`. An entry with no `icon` shows a dot.

The marker's color comes from the entry's `tone` when it has one, and from its `state` when it does not.

| State | Marker | Line below the marker | Text announced |
|---|---|---|---|
| `done` | Filled, primary color, with a check when `marker` is `dot` | Filled | "Done" |
| `current` | Filled, primary color, with a ring | Not filled | "Current step" |
| `upcoming` | Outline, muted color | Not filled | "Upcoming" |
| None | Filled, primary color | Not filled | Nothing |

`setCurrent(id)` makes that entry `current`, every entry before it `done` and every entry after it `upcoming`. `setCurrent(null)` clears the state of every entry.

## 6. Progress on the line

`progress` takes one of three values.

- `none` (default): the line is one plain color, apart from the filled parts that the states draw.
- `status`: the line is filled from the top to the `current` entry's marker. With no `current` entry it is filled to the last `done` entry, and with neither it is not filled.
- `scroll`: the line is filled from the top to the reading line, and entries fade in as they come into view.

### 6.1 Scroll mode

- **The reading line** is the middle of the scrolling area.
- **The scrolling area** is chosen by these options:
  - By default it is the page.
  - `scrollContainer` takes the element that scrolls, for a timeline inside a scrolling panel.
  - `height` makes the component scroll inside itself. Setting both `height` and `scrollContainer` throws an error.
- **Fill:** one passive scroll listener schedules one measurement per animation frame. The fill is the part of the line above the reading line.
- **The active entry** is the last entry whose marker is above the reading line. When it changes, `activeChange` fires and the entry gets the class `vtl-entry-active`.
- **Fade-in:** an `IntersectionObserver` reveals each entry once, as it comes into view.
- **Size changes:** a `ResizeObserver` measures again when the size changes.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, entries are shown without the fade, and the fill moves without a transition. The fill and `activeChange` still work.
- **Why JavaScript and not CSS:** CSS scroll-driven animations are not Baseline Widely available (#347), so they are not used.

## 7. API

### 7.1 Factory

`createVerticalTimeline(containerId: string, options: VerticalTimelineOptions): VerticalTimelineHandle`. This is the container-first form that ADR-134 requires for new components.

### 7.2 Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `entries` | `VerticalTimelineEntry[]` | `[]` | |
| `layout` | `"gutter" \| "single" \| "center"` | `"gutter"` | |
| `alternate` | `boolean` | `true` | `center` only |
| `marker` | `"dot" \| "number" \| "icon"` | `"dot"` | |
| `progress` | `"none" \| "status" \| "scroll"` | `"none"` | |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | |
| `interactive` | `boolean` | `false` | Entries can be clicked and focused |
| `dateFormat` | `Intl.DateTimeFormatOptions` | `{ year: "numeric", month: "short", day: "numeric" }` | For `Date` labels |
| `locale` | `string` | The browser's | For `Date` labels |
| `height` | `string` | None | A CSS length. The component scrolls inside itself |
| `scrollContainer` | `HTMLElement` | None | Host only. The element that scrolls in `scroll` mode |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | None | Makes each title a heading of that level, section 8 |
| `ariaLabel` | `string` | `"Timeline"` | |
| `cssClass` | `string` | None | |
| `onEntryClick` | `(entry) => void` | None | Needs `interactive` |
| `onActiveChange` | `(entry \| null) => void` | None | `scroll` mode only |

### 7.3 Handle

| Method | What it does |
|---|---|
| `setEntries(entries)` | Replaces all entries |
| `appendEntries(entries)` | Adds entries at the end, for a journal that grows |
| `updateEntry(id, patch)` | Changes the fields of one entry. Throws for an unknown `id` |
| `setCurrent(id \| null)` | See section 5 |
| `scrollToEntry(id)` | Scrolls the scrolling area so the entry's marker is on the reading line |
| `getEntries()` | Returns a copy of the entries |
| `getActiveEntry()` | The active entry in `scroll` mode, or `null` |
| `setData`, `on`, `getState`, `setState` | The Surface contract, section 10 |
| `destroy()` | Removes all DOM, listeners and observers. Safe to call twice |

## 8. Keyboard and accessibility

- **Structure:**
  - The timeline is an `<ol>` with `aria-label`, and each entry is an `<li>`.
  - The title is a heading only when the host asks for one, through `headingLevel`. It is a `<p>` with strong styling when there is no `headingLevel`, so the component does not break a page's heading order.
  - Date labels are `<time datetime="...">`.
  - The `current` entry has `aria-current="step"`.
  - Each state adds visually hidden text from section 5.
  - Markers and the line have `aria-hidden="true"`.
- **When `interactive` is true:**
  - The list is one Tab stop with a roving `tabindex` on the entries.
  - Up and Down move between entries, and Home and End move to the first and the last entry.
  - Enter and Space fire `entryClick`.
  - Focus is shown with the theme's focus ring.
  - The keydown handler starts with `if (typeof e.key !== "string") { return; }` and logs through `logTrace`.
- **When `interactive` is false:** the component adds no Tab stops. Links and buttons inside `content` keep their own.

## 9. Theme, sizes and logging

- Colors come from theme tokens, so dark mode needs no extra rules. The tones use the theme's success, warning, danger and info tokens.
- `sm`, `md` and `lg` set the marker size, the line width, the gaps and the text sizes.
- Class names start with `vtl-`.
- The component logs creation, data changes, `setCurrent`, `scrollToEntry` and `destroy` through the library's logging, at the levels other components use.

## 10. Canvas and agents

- **Manifest:** `verticaltimeline.manifest.ts`, at the `surface` level.
  - `setData` takes `entries`.
  - The channels are `entryClick` and `activeChange`.
  - `stateKeys` is `["currentId"]`.
  - `setState({ currentId })` calls `setCurrent`.
- **Host-only options:** `content`, `data` and `scrollContainer`. Each says why in its JSDoc. Every other option is visible to the protocol and has JSDoc on its own line.
- **When agents choose it:**
  - `agent.useWhen`: processes, histories, roadmaps and page stories.
  - `agent.avoidWhen`: activity logs (use ActivityFeed), wizards (use Stepper), and time on an axis (use Timeline).
- **Catalog:** the component appears in `dist/a2ui/catalog/v1.json`, and the catalog baseline is rewritten and committed.
- **Scrolling:** the component scrolls inside itself only when `height` is set. The README says that canvas marks on that region are tied to this structure.

## 11. Ribbon

The Ribbon does not need a version of this component.

## 12. Tests

- **Unit tests (`verticaltimeline.test.ts`):**
  - Each layout.
  - Each marker type.
  - Each state and tone.
  - Date and text labels.
  - Text set with `textContent`.
  - Errors for a duplicate `id`, a second `current` entry, an unknown `id`, and `height` with `scrollContainer`.
  - The methods `setEntries`, `appendEntries`, `updateEntry` and `setCurrent`, including the `status` fill.
  - Keyboard movement when `interactive` is true.
  - That `destroy()` removes everything.
- **Browser tests (Playwright, on `file://` pages):**
  - The `scroll` fill and `activeChange` on page scroll and inside a `scrollContainer`.
  - The fade-in.
  - Reduced motion.
  - `scrollToEntry`.
  - The fold under 576 px.
- **Required checks:**
  - The conformance suite.
  - The A2UI catalog render test.
  - A gesture test in `tests/a2ui-components/` for `entryClick`.

## 13. Deliverables

- In `components/verticaltimeline/`:
  - `verticaltimeline.ts`
  - `verticaltimeline.scss`
  - `verticaltimeline.manifest.ts`
  - `verticaltimeline.conformance.ts`
  - `verticaltimeline.test.ts`
  - `README.md`
- `demo/components/verticaltimeline.html`, with one example for each use in section 1. The `scroll` example is long enough to scroll.
- The Component Studio entry, the Layout Studio stencil, and the rows in `docs/COMPONENT_REFERENCE.md`, `docs/AGENT_QUICK_REF.md` and `demo/index.html`.
- A line in `CHANGELOG.md`.

## 14. Out of scope

- Images that rotate or move with the scroll, as in the Webflow example. The host can do this through `content`.
- Grouping entries under headings that stay pinned.
- Horizontal layouts, because Timeline covers those.
- Loading more entries when the reader reaches the end. The host calls `appendEntries`.
