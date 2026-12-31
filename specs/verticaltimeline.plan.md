# VerticalTimeline Implementation Plan

> **For agentic workers:** executed inline in this session (the owner's rule: no subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `components/verticaltimeline`, as `specs/verticaltimeline.prd.md` describes, and wire it into the demo, the studios, the docs and the agent catalog.

**Architecture:** One class, `VerticalTimeline`, renders an `<ol>` of entries. Each entry has a marker and, except the last, a line segment from its marker to the next marker. A segment's fill is `transform: scaleY(var(--vtl-seg))`. The stylesheet fills `done` and reached segments. In `scroll` mode, script sets `--vtl-seg` on each segment once per animation frame. So `none` and `status` need no measurement, and `scroll` needs measurement only.

**Tech Stack:** TypeScript (IIFE-wrapped by the build), SCSS against `src/scss/variables`, Vitest with jsdom, Playwright.

## Global Constraints

- Factory `createVerticalTimeline(container: string | HTMLElement, options)`, container-first (ADR-134). The manifest declares `factoryStyle: "container-first"`.
- Class names start with `vtl-`. The log prefix is `[VerticalTimeline]`.
- All text through `textContent`. No `innerHTML`.
- No fallback code: invalid input throws an error that names the problem.
- Keydown handlers start with `if (typeof e.key !== "string") { return; }` and call `logTrace`.
- Code lines are at most 120 characters.
- LANGUAGE.md: plain English, no semicolons in prose, no contractions, American spelling.
- Test names contain no `'` or backtick. No `expect` inside an `if` or a loop. No `.not.toThrow()` as the only assertion.
- Colors are theme tokens only: `--theme-primary`, `--theme-border-color`, `--theme-text-*`, `--theme-success-text`, `--theme-warning-text`, `--theme-danger-text`, `--theme-info-text`, `--theme-focus-border`.
- Never break existing users: no existing component changes behavior.
- Run `npm test`, `npm run test:e2e`, `npm run test:structure` and `npm run check:baselines -- origin/main` one at a time, then push to main and wait for CI on the full SHA.

## Files

| File | Responsibility |
|---|---|
| `components/verticaltimeline/verticaltimeline.ts` | Types, checks, the class, the factory, the global |
| `components/verticaltimeline/verticaltimeline.scss` | Layouts, markers, segments, states, tones, sizes, fold, motion |
| `components/verticaltimeline/verticaltimeline.manifest.ts` | The capability manifest |
| `components/verticaltimeline/verticaltimeline.conformance.ts` | Mount fixtures and channel triggers |
| `components/verticaltimeline/verticaltimeline.test.ts` | Unit tests |
| `components/verticaltimeline/README.md` | Usage and API |
| `tests/verticaltimeline.spec.ts` | Browser tests on the demo page |
| `demo/components/verticaltimeline.html` | Demo page |
| `components/globals.d.ts` | The global's type |
| `demo/index.html`, `demo/studio/component-studio.html` | The demo card, the Component Studio entry and help |
| `components/diagramengine/diagramengine.ts`, `components/diagramengine/src/stencils-ui-components.ts` | The Layout Studio stencil |
| `components/diagramengine/diagramengine-embed.test.ts`, `scripts/audit-counts.mjs` | The stencil counts |
| `tests/a2ui-catalog-render.spec.ts`, `tests/a2ui-components/b6-data.spec.ts` | Catalog render and gesture tests |
| `specs/agentui/published/catalog-v1.json` | The catalog baseline |
| `COMPONENT_INDEX.md`, `MASTER_COMPONENT_INDEX.md`, `MASTER_COMPONENT_LIST.md`, `docs/AGENT_QUICK_REF.md`, `docs/COMPONENT_REFERENCE.md`, `CHANGELOG.md`, `agentknowledge/concepts.yaml`, `agentknowledge/history.jsonl` | Registries and docs |

## Shared names

```typescript
export type VerticalTimelineState = "done" | "current" | "upcoming";
export type VerticalTimelineTone = "success" | "warning" | "danger" | "info";
export type VerticalTimelineLayout = "gutter" | "single" | "center";
export type VerticalTimelineMarker = "dot" | "number" | "icon";
export type VerticalTimelineProgress = "none" | "status" | "scroll";
export type VerticalTimelineSize = "sm" | "md" | "lg";
export interface VerticalTimelineEntry { /* as specs/verticaltimeline.prd.md section 3 */ }
export interface VerticalTimelineOptions { /* section 7.2 */ }
export interface VerticalTimelineHandle
{
    setEntries(entries: VerticalTimelineEntry[]): void;
    appendEntries(entries: VerticalTimelineEntry[]): void;
    updateEntry(id: string, patch: Partial<VerticalTimelineEntry>): void;
    setCurrent(id: string | null): void;
    scrollToEntry(id: string): void;
    getEntries(): VerticalTimelineEntry[];
    getActiveEntry(): VerticalTimelineEntry | null;
    getElement(): HTMLElement | null;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
    destroy(): void;
}
```

DOM, for each entry:

```html
<li class="vtl-entry vtl-state-done vtl-tone-success vtl-side-right" data-id="a">
  <div class="vtl-label"><time datetime="2021-05-01T00:00:00.000Z">May 1, 2021</time></div>
  <div class="vtl-marker" aria-hidden="true"><i class="bi bi-flag"></i> or "1" or nothing</div>
  <div class="vtl-content">
    <p class="vtl-eyebrow">…</p>
    <h3 class="vtl-title">…</h3> or <p class="vtl-title">…</p>, holding a <button class="vtl-hit"> when interactive
    <p class="vtl-body">…</p> <ul class="vtl-items">…</ul> <ul class="vtl-tags">…</ul> host content
    <span class="visually-hidden">Done</span>
  </div>
  <div class="vtl-media"><img src alt></div>
  <div class="vtl-segment" aria-hidden="true"><div class="vtl-segment-fill"></div></div>
</li>
```

The root is `div.vtl.vtl-<layout>.vtl-<size>.vtl-progress-<progress>`, plus `vtl-interactive`, `vtl-alternate` and `cssClass`. When `height` is set, it holds `div.vtl-scroll` with that height, which holds the `ol.vtl-list`. Otherwise it holds the list directly.

---

### Task 1: Rendering, checks and the data methods

**Files:** create `verticaltimeline.ts` and `verticaltimeline.test.ts`.

- [ ] **Step 1: Write the failing tests.** Each is one `test()` in `describe("VerticalTimeline")`. The container is created in `beforeEach` and removed in `afterEach`.
  - Renders an `ol.vtl-list` with `aria-label` "Timeline" by default, and one `li.vtl-entry` for each entry, in order, each with its `data-id`.
  - Puts the root classes `vtl vtl-gutter vtl-md vtl-progress-none` by default. With `{ layout: "center", size: "lg", progress: "scroll", cssClass: "x" }`, it puts `vtl-center vtl-lg vtl-progress-scroll vtl-alternate x`. With `alternate: false`, there is no `vtl-alternate`.
  - In `center` with `alternate`, entries get `vtl-side-right` and `vtl-side-left` in turn, starting right. Without `alternate`, all get `vtl-side-right`.
  - A `Date` label renders `<time datetime>` with the ISO string, formatted by `Intl.DateTimeFormat("en-US", { year: "numeric", month: "long" })` when `locale: "en-US"` and that `dateFormat` are given. The test expects "May 2021" for `new Date(2021, 4, 15)`.
  - A text label renders as text, with no `<time>`.
  - It renders eyebrow, title, body, items, tags, image (`src` and `alt`) and host `content` in that order inside `.vtl-content`, except the image, which is in `.vtl-media`.
  - Text with markup, such as `<b>x</b>`, appears as text: `title.textContent` equals the string and `title.children.length` is 0.
  - The title is a `<p>` without `headingLevel`, and an `<h4>` with `headingLevel: 4`.
  - `marker: "number"` writes 1, 2, 3 in the markers. `marker: "icon"` writes an `<i>` whose `className` is the entry's `icon` exactly. An entry with no `icon` has an empty marker.
  - Every entry except the last has one `.vtl-segment`, and the last has none.
  - It throws for each of: a missing container id, a duplicate `id`, an empty `title`, two `current` entries, an unknown `state`, an unknown `tone`, an invalid `Date`, an unknown `layout`, `marker`, `progress` or `size`, a `headingLevel` of 1, and `height` with `scrollContainer`. Each is its own test, with `toThrow(/…/)` matching a word of the message.
  - `setEntries` replaces the entries, `appendEntries` adds at the end and moves the last segment, and `updateEntry` changes one entry's title in place, while the others keep their elements (checked with `toBe`).
  - `updateEntry` throws for an unknown id, and for a patch whose `id` differs.
  - `getEntries` returns a copy: pushing to it does not change the next `getEntries().length`.
  - `destroy()` empties the container, and a second call leaves it empty. Use `destroyProbe` from `tests/destroy-probe` as `pricingtable.test.ts` does.
- [ ] **Step 2:** `npx vitest run components/verticaltimeline` fails, because the module does not exist.
- [ ] **Step 3: Implement.**
  - Copy the logging preamble with all five shims from `components/stepper/stepper.ts` lines 20 to 65, with `LOG_PREFIX = "[VerticalTimeline]"`.
  - Add `resolveContainer`, `createElement` and `textElement` as in `pricingtable.ts`.
  - `checkOptions(options)` and `checkEntries(entries)` throw the errors above. Messages start with `${LOG_PREFIX}` and name the entry id.
  - The class keeps `entries: VerticalTimelineEntry[]` and a `Map<string, HTMLLIElement>`. `render()` rebuilds the list. `buildEntry(entry, index)` returns one `li`. `refreshSides()` and `refreshSegments()` run after every data change.
  - Add `createVerticalTimeline` and `window.createVerticalTimeline`.
- [ ] **Step 4:** the unit tests pass.

### Task 2: States, `setCurrent` and the status fill

- [ ] **Step 1: Write the failing tests.**
  - Each `state` adds `vtl-state-<state>` and hidden text "Done", "Current step" or "Upcoming" in a `.visually-hidden` span. An entry with no state has no span.
  - The `current` entry's `li` has `aria-current="step"`, and no other entry has it.
  - `tone` adds `vtl-tone-<tone>`.
  - `setCurrent("b")` on entries a, b, c gives the states done, current and upcoming. `setCurrent(null)` removes all three state classes, and `getEntries()` has no `state` on any entry.
  - `setCurrent` throws for an unknown id.
  - With `progress: "status"` and `b` current, `a` has `vtl-reached` and `b` and `c` do not. With `progress: "none"`, no entry has `vtl-reached`.
- [ ] **Step 2:** the tests fail.
- [ ] **Step 3: Implement.** `setCurrent` rewrites `state` on each stored entry and calls `refreshEntry` for each. `refreshSegments()` adds `vtl-reached` to the entries before the `current` one when `progress` is `status`.
- [ ] **Step 4:** the tests pass.

### Task 3: Interaction, the surface contract, the manifest and conformance

**Files:** also create `verticaltimeline.manifest.ts` and `verticaltimeline.conformance.ts`.

- [ ] **Step 1: Write the failing tests.**
  - With `interactive: true`, each title holds a `button.vtl-hit` of `type="button"` with the title as its text. The first has `tabindex="0"` and the others `-1`. Without `interactive`, there are no buttons.
  - A click on the second button calls `onEntryClick` with the stored entry, then the `on("entryClick")` handler with `{ id: "b", title: "B" }`. The test records the calls in order in one array.
  - ArrowDown from the first button moves focus to the second and swaps their `tabindex`. ArrowUp moves back. End goes to the last and Home to the first. Enter and Space each fire `entryClick` once.
  - `on("other")` throws. The unsubscribe stops the handler.
  - `setData("entries", list)` replaces the entries. `setData("other", [])` throws.
  - `getState()` returns `{ currentId: "b" }` when `b` is current, and `{ currentId: null }` when none is. `setState(getState())` on a second timeline gives the same `currentId`.
- [ ] **Step 2:** the tests fail.
- [ ] **Step 3: Implement.**
  - One `click` and one `keydown` listener on the root, removed in `destroy()`.
  - The keydown handler starts with the `typeof e.key` guard and calls `logTrace`.
  - The manifest is shaped like `pricingtable.manifest.ts`:
    - `name: "verticaltimeline"`, `factory: "createVerticalTimeline"`, `label: "Vertical Timeline"`, `icon: "bi-list-nested"` and `category: "content"`.
    - `emits`: `entryClick` (record, `legacyOption: "onEntryClick"`) and `activeChange` (record, `legacyOption: "onActiveChange"`).
    - `accepts: [{ name: "entries", payload: "collection", required: false }]` and `stateKeys: ["currentId"]`.
    - `protocol.hostOnly`: `entries[].content`, `entries[].data` and `scrollContainer`, each with its reason.
    - `defaultSize: { w: 640, h: 480 }`, `defaultOptions: { entries: [] }`, `factoryStyle: "container-first"`, `conformance: "surface"` and `priority: 40`.
  - The conformance glue:
    - `options` holds three entries, `interactive: true` and `progress: "scroll"`.
    - The `entryClick` trigger clicks the first `.vtl-hit`.
    - The `activeChange` trigger calls `setEntries` with three new ids, which measures at once.
- [ ] **Step 4:** the unit tests pass, and `npx vitest run runtime` passes the conformance suite for the new component.

### Task 4: Scroll mode

- [ ] **Step 1: Write the failing tests.** jsdom has no layout, so these stub `getBoundingClientRect` on the markers and the segments.
  - With `progress: "scroll"`, a window 800 tall (reading line at 400) and the marker centers stubbed at y = 100, 380 and 900, the first measurement makes `b` active. `onActiveChange` gets `b`, `on("activeChange")` gets `{ id: "b", title: "B" }`, and `b` has `vtl-entry-active`.
  - A segment stubbed from y = 380 to 420 (half above the reading line) gets the style `--vtl-seg` set to 0.5.
  - Entries start with `vtl-pending` in scroll mode and without it when `matchMedia("(prefers-reduced-motion: reduce)")` matches. The test stubs `window.matchMedia` for both.
  - `destroy()` removes the window scroll listener: a spy on `window.removeEventListener` sees `"scroll"`.
  - `scrollToEntry("c")` calls `window.scrollBy` with `top` equal to c's marker center minus the reading line.
  - With `height: "300px"`, the root holds `.vtl-scroll` with `style.height` "300px", and the scroll listener is on that element.
- [ ] **Step 2:** the tests fail.
- [ ] **Step 3: Implement.**
  - The scroll area is `scrollContainer`, else `.vtl-scroll` when `height` is set, else `window`.
  - One passive `scroll` listener schedules `measure()` through `requestAnimationFrame`, with at most one frame pending.
  - A `ResizeObserver` on the list does the same.
  - `measure()` reads every marker and segment rectangle first, then writes `--vtl-seg` and the active class, so there is no layout thrashing.
  - An `IntersectionObserver` removes `vtl-pending` and stops watching that entry.
  - `destroy()` cancels the pending frame and disconnects both observers.
- [ ] **Step 4:** the tests pass.

### Task 5: Stylesheet

- [ ] **Step 1:** Write `verticaltimeline.scss`.
  - **Custom properties on `.vtl`:**
    - `--vtl-marker`: 0.75rem, 1rem and 1.5rem for `sm`, `md` and `lg`, and 1.5rem, 1.75rem and 2.25rem for `number` and `icon`.
    - `--vtl-line`: 2px.
    - `--vtl-gap`: 1.5rem, 2rem and 2.5rem.
    - `--vtl-gutter`: 8rem.
    - `--vtl-col-gap`: 1rem.
  - **Grid on each `li.vtl-entry`:**
    - `gutter`: `var(--vtl-gutter) var(--vtl-marker) 1fr`.
    - `single`: `var(--vtl-marker) 1fr`, with the label above the title.
    - `center`: `1fr var(--vtl-marker) 1fr`, with the content and media columns swapped for `vtl-side-left`.
  - **Segments:** absolutely placed from the marker center to the next marker center, using `padding-bottom: var(--vtl-gap)` on the `li`.
    - The fill uses `transform: scaleY(var(--vtl-seg, 0))` from the top.
    - `.vtl-state-done` and `.vtl-reached` set `--vtl-seg: 1`.
  - **Markers:**
    - `done` and `current` are filled with `--theme-primary`, and `current` adds a ring.
    - `upcoming` is an outline in `--theme-border-color`.
    - The tones use the `-text` tokens.
  - **Interaction:** `.vtl-hit::after` stretches over the entry, host content sits above it, and the focus ring uses `--theme-focus-border`.
  - **Fold:** `container-type: inline-size` on `.vtl`, and `@container (max-width: 575.98px)` folds every layout to `single`.
  - **Motion:**
    - `.vtl-pending` has opacity 0 and is moved 1rem down, with a 400 ms transition.
    - `.vtl-progress-scroll` gives `.vtl-segment-fill` a 120 ms transform transition.
    - `@media (prefers-reduced-motion: reduce)` removes both transitions.
- [ ] **Step 2:** `npm run build:components:css` compiles with no error.

### Task 6: Demo page and browser tests

- [ ] **Step 1: Write the demo page**, `demo/components/verticaltimeline.html`, copying the head and shell of `demo/components/pricingtable.html`. It has four sections:
  - **`#vt-history`:** a `gutter` journal with `Date` labels and eyebrows.
  - **`#vt-process`:** a `center` process with `marker: "number"`, text labels, `progress: "status"` and Next and Reset buttons that call `setCurrent`.
  - **`#vt-roadmap`:** a `single` roadmap with `marker: "icon"`, tones and `interactive: true`, which writes the clicked entry into `#vt-roadmap-out`.
  - **`#vt-story`:** a `center` story with images, `progress: "scroll"` and eight entries.
- [ ] **Step 2: Write `tests/verticaltimeline.spec.ts`**, with these tests on the demo page:
  - The story fill grows after scrolling down: the first segment's `--vtl-seg` is greater than 0 after `window.scrollBy(0, 600)`.
  - An entry becomes active.
  - Pending entries become visible.
  - With reduced motion emulated (`page.emulateMedia({ reducedMotion: "reduce" })`), no story entry has `vtl-pending`.
  - At a viewport 400 wide, the center entries' content starts to the right of the marker.
  - The roadmap's ArrowDown and Enter write the second entry's title into the output.
  - The process's Next button moves `aria-current`.
- [ ] **Step 3:** `npm run build`, then `npx playwright test tests/verticaltimeline.spec.ts` passes. Every new browser test fails on main, because the page does not exist there.

### Task 7: Registries, docs and the agent catalog

- [ ] **Step 1: Register the component and add its docs.**
  - Add `globals.d.ts`, the demo card, the Component Studio entry and help, and the stencil. In the stencil, draw a vertical line with three dots and two text bars to their right.
  - Update the stencil counts (+1 in each of the four places), and the `diagramengineLines` count in `audit-counts.mjs` with its dated comment.
  - Write the README, from the spec's sections 3 to 8, with the quick start.
  - Update `COMPONENT_INDEX.md`, `MASTER_COMPONENT_INDEX.md` and `MASTER_COMPONENT_LIST.md` with a new entry and its counts. Its section number is the next free one in the most fitting section, found by reading the file.
  - Add the `docs/AGENT_QUICK_REF.md` block, and regenerate `docs/COMPONENT_REFERENCE.md` with `npm run generate:docs`.
  - Add the `CHANGELOG.md` line, the `agentknowledge/concepts.yaml` concept and the `agentknowledge/history.jsonl` line.
- [ ] **Step 2: Agent catalog.**
  - `npm run build` prints no `[agentui]` problem.
  - Add `VerticalTimeline` to `tests/a2ui-catalog-render.spec.ts`.
  - Add a gesture test for `entryClick` in `tests/a2ui-components/b6-data.spec.ts`, in the form of the PricingTable test in `b8-shell.spec.ts`.
  - Rewrite the baseline with the documented command, and commit `specs/agentui/published/catalog-v1.json`.
- [ ] **Step 3:** `npm test`, then `npm run test:e2e`, then `npm run test:structure`, then `npm run check:baselines -- origin/main`, one at a time. All pass.
- [ ] **Step 4: Commit and push.**
  - Stage the files by path and commit `feat(verticaltimeline): …`, with the `Co-Authored-By` line.
  - Push to main and check that origin equals HEAD.
  - Wait for CI on the full SHA.
