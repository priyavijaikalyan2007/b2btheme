# EventList

**Asked by:** the owner, 1 January 2027, as one of two new components: a Calendar, and an Event List that is "calendar or other driven" with a graphical view and a flat view.
**Order chosen by the owner:** the Event List comes first. The Calendar follows in five parts: the model and core views, availability, overlays and markers, several calendars, then editing and reminders.
**Design chosen by the owner:** one component with three views, 2 January 2027, after the outline in five sections.
**Component:** `components/eventlist`, new. It goes straight to main.

## 1. Summary

An event list shows events of any kind in time order. Meetings, releases, incidents, deployments, orders and audit entries are all events. The list groups them, filters them, searches them and loads more of them as the person scrolls.

The same events can be drawn in three views:

- **Rows:** one line per event, for dense lists.
- **Cards:** one card per event, with more detail and a host area for extra content.
- **Rail:** cards beside a vertical time line, grouped by day, with a mark for now.

The person can view the times in any time zone. The app can also pass the hint zones that its settings configure, and each time then shows small hints in those zones, such as `PST 9:00 · EST 12:00 · UTC 17:00`.

## 2. Decisions

1. **One component, three views over one store.** The views differ only in how one event is drawn. Separate components would repeat the store, the filter bar, the virtual list and the keyboard model.
2. **Events of any kind.** The list does not assume calendar entries. Types, statuses and the ways an event holds time are declared by the host.
3. **The host decides where filtering happens.** Without a `query` callback, the list filters the events it holds. With one, the host's server filters and pages.
4. **Its own small filter bar, not FacetSearch.** FacetSearch carries an app's query grammar, which is tech debt (#203). The list needs only a search box and facet choices.
5. **Group by any field.** Day is the default. The rail view draws only when grouped by day.
6. **Any time zone.** The display zone defaults to the browser's. The person can switch to any zone through the existing TimezonePicker. The host can offer a one-click row of zones, and can add hint zones that the app's own settings configure.
7. **Color and `showAs` from fixed vocabularies.** Colors are the theme's seven group slots and its four semantic colors, never raw colors. `showAs` kinds are declared with a pattern, and the Calendar will reuse the same kinds.
8. **Errors throw.** A bad option or a bad event throws with a message that names it. The list never skips, guesses or falls back.

## 3. Events

```typescript
/** Milliseconds since the epoch, an ISO 8601 string with an offset, or a Date. */
export type EventTime = number | string | Date;

export interface EventListPerson
{
    /** Keys the people facet. The email is used when there is no id, then the name. */
    id?: string;
    name: string;
    email?: string;
    avatarUrl?: string;
}

export interface EventListAction
{
    id: string;
    label: string;
    /** A whole icon class of any family, such as "bi bi-pencil". */
    icon?: string;
}

export interface EventListEvent
{
    /** Unique within the list. */
    id: string;
    title: string;
    start: EventTime;
    /** Makes the event a span. It must not be before start. */
    end?: EventTime;
    /** Whole days. start and end are read as dates, and end is the last day. */
    allDay?: boolean;
    /** The IANA zone the event was set in. It shows as one more hint, section 7. */
    timeZone?: string;
    /** The id of a declared type. */
    type?: string;
    /** The id of a declared status. */
    status?: string;
    /** The id of a declared showAs kind, section 6. */
    showAs?: string;
    /** A palette name, section 6. It wins over the type's color. */
    color?: EventListColor;
    location?: string;
    people?: EventListPerson[];
    tags?: string[];
    /** Plain text, set with textContent. Never HTML. */
    description?: string;
    actions?: EventListAction[];
    /** Shows a "repeats" mark. The Calendar uses it later. */
    repeats?: boolean;
    /** The host's own values, for grouping and facets. */
    fields?: Record<string, string | number | boolean>;
}
```

- **Declared vocabularies.** `types`, `statuses` and `showAsKinds` are lists the host declares:
  - A type is `{ id, label, icon?, color? }`.
  - A status is `{ id, label, tone? }`, where `tone` is `"success" | "warning" | "danger" | "info"`. It draws as a StatusBadge.
  - A `showAs` kind is `{ id, label, pattern }`, section 6.
- **Parsing.** The store parses each time once: moments into milliseconds, and all-day dates into a `YYYY-MM-DD` key.
- **Errors.** `setEvents`, `addEvents` and `updateEvent` throw an error that names the event id and the field for any of these:
  - a missing `id` or `title`
  - a time that does not parse, or an ISO string with no offset
  - an `end` before its `start`
  - a duplicate `id`
  - a `type`, `status` or `showAs` that was not declared
  - a `color` outside the palette
  - a `timeZone` that `Intl` does not know

## 4. Views

### 4.1 Shared parts

- **The header:**
  - The view switch, shown when more than one view is offered.
  - The group choice, shown when `groupChoices` is given.
  - The zone controls, section 7.
  - The filter bar, section 5.
  - The selection bar. It replaces the header while events are selected, with the count and the bulk actions.
- **Group headers:** they stick to the top while their group scrolls and show a count.
  - Day groups read "Today", "Tomorrow" or "Saturday, January 2", in the display zone, through `Intl.DateTimeFormat`.
  - Empty groups do not show.
- **States:**
  - The first load shows SkeletonLoader rows.
  - A list with no events shows EmptyState.
  - A filter that matches nothing shows EmptyState with "Clear filters".
  - A failed load shows an inline error with "Try again".
- **Width:** under 480 px of container width, a container query stacks the time above the title in rows, narrows the rail and wraps the hints under the time.

### 4.2 Rows

- One line per event:
  - the color bar, section 6
  - the time, "All day", or a range such as "9:00 – 10:30", with the hint line under it
  - the type icon and the title
  - the status badge
  - the location
  - up to three people as avatar-only PersonChips, then "+N"
  - the repeats mark
  - a ⋯ button for the actions
- Expanding a row opens it in place. The open row shows the description, the tags as Pills, the `showAs` label and the actions as buttons.

### 4.3 Cards

- One card per event, in a single column:
  - a header with the type icon, the title, the status badge and the ⋯ button
  - the time, with the hints on the same line
  - the location and the `showAs` label
  - PersonChips and tags as Pills
  - the description, clamped to three lines
  - the host's content area, from `renderContent`
  - up to three action buttons, with the rest under ⋯
- Expanding a card removes the clamp on the description.
- A single column keeps the virtual list simple and reads well in narrow panes.

### 4.4 Rail

- Offered only when grouped by day.
- A vertical line runs down the left. Each day header is a node on the line.
- Each event is a dot on the line, with a card beside it. The dot takes the event's color, and its fill follows `showAs`, section 6.
- A "now" line marks the point between past and future when the list covers today. It moves once a minute.
- **Changing the group:**
  - Choosing a group other than day while the rail is shown switches the view to cards, or to rows when cards are not offered. The view switch shows the change.
  - `setView("rail")` while not grouped by day throws.
  - When `rail` is the only view, `groupChoices` must be absent, or the factory throws.

## 5. Filtering, grouping and loading

### 5.1 The filter bar

- **Search:** a SearchBox with a 200 ms debounce.
- **Facets:** each facet in `facets` is a button, such as "Type ▾", that opens a list of check boxes with counts. The chosen values show under the bar as removable Pills.
- **Date range:** From and To DatePickers, both empty until chosen.
- **`facets`** lists the facets to offer, in order: `"type"`, `"status"`, `"showAs"`, `"people"`, `"tags"`, `"date"`, or `{ field, label }` for a host field.

```typescript
export interface EventListFilters
{
    search?: string;
    /** Facet id to the chosen values. A host field's facet id is its field name. */
    facets?: Record<string, string[]>;
    range?: { from?: EventTime; to?: EventTime };
}
```

### 5.2 Filtering in the list (no `query`)

- Search matches the title, location, description, tags and people names. It ignores case and accents.
- Values inside one facet widen the match: type A or type B.
- Different facets narrow it: type A and status B.
- The date range keeps any event that overlaps it.
- Chips show counts.

### 5.3 Filtering by the host (`query`)

```typescript
export interface EventListQuery
{
    filters: EventListFilters;
    groupBy: string;
    order: "ascending" | "descending";
    timeZone: string;
    /** null for a new search, or the next value of the previous answer. */
    cursor: string | null;
    signal: AbortSignal;
}

export interface EventListPage
{
    events: EventListEvent[];
    next?: string;
    /** Facet id to value to count. Chips show counts only when this is given. */
    counts?: Record<string, Record<string, number>>;
}
```

- Each change to the search, filters, group, order or zone sends one request with `cursor: null`.
- A newer request aborts the older one through `signal`. Only the latest answer is drawn.
- The answer replaces the events.
- A rejected request shows the inline error and keeps the events already on screen. "Try again" sends the same request.

### 5.4 Paging

- When an answer has `next`, a "Load more" button ends the list. It sends the same request with that cursor and adds the answer's events.
- With `autoLoad`, the list loads the next page when the end comes within one screen.
- Without `query`, the host holds all events and there is no paging.

### 5.5 Grouping and order

- `groupBy` is `"day"` (the default), `"type"`, `"status"`, `"showAs"`, or a key in `fields`.
- Day groups use the display zone.
  - A span that crosses midnight sits under its start day and reads "until Monday, January 4".
  - All-day events come first in their day.
- Type, status and `showAs` groups follow the declared order. Field groups sort by value.
- `order` is `"ascending"` (an agenda) or `"descending"` (a history). It orders the groups and the events inside them.
- Ties break by start, then title, then id, so the order is stable.

### 5.6 Live changes

- `addEvents`, `updateEvent` and `removeEvent` change the store. The views redraw only the rows affected.
- When a change lands above the visible part, the scroll position stays anchored.
- Added events above the visible part raise a "N new events" bar. Choosing it scrolls to the first of them.
- With `query`, live events show as the host gives them. The host decides whether they match its filter.

### 5.7 Virtual rendering

- Only the visible events draw, plus one screen above and below.
- Heights start from an estimate per view. A ResizeObserver measures each event as it draws, and again when it expands or its content area grows.
- The focused event is never recycled, so focus survives scrolling.

## 6. Color and showAs

### 6.1 Color

- `EventListColor` is `"group-1"` to `"group-7"`, or `"success"`, `"warning"`, `"danger"` or `"info"`.
  - The group slots are the theme's `--theme-group-bg-N` and `--theme-group-fg-N` pairs. They are checked at 7.8:1 to 9.3:1 and redefined for dark mode.
- An event's `color` wins over its type's `color`. An event with neither has no color.
- `colorStyle` sets where the color goes:
  - `"bar"` (the default): a 4 px bar on the left, the full height of the row or card.
  - `"tint"`: the row or card takes the slot's background, and its text takes the slot's foreground.
  - `"both"`: the bar and the tint.
- The type icon and the rail dot take the color in every style.

### 6.2 showAs

- A kind is `{ id, label, pattern }`, where `pattern` is `"solid" | "hatch" | "crosshatch" | "outline"`.
- The defaults, when the host declares no `showAsKinds`:

| id | Label | Bar | Rail dot |
|---|---|---|---|
| `busy` | Busy | solid | filled |
| `tentative` | Tentative | diagonal hatch | half filled |
| `free` | Free | outline | hollow |
| `away` | Away | cross-hatch | crossed |

- The host can rename these or declare its own, such as "Committed", with any of the four patterns.
- Color gives the hue and `showAs` gives the pattern, so a bar is a hatched `group-3` bar, for example. An event with no `showAs` draws solid.
- The pattern sits on the bar and the rail dot only, never behind text.
- **Accessibility:**
  - The pattern and the color are never the only cue. The label shows as text in cards and open rows, and it is part of the event's accessible name.
  - In forced-colors mode the bar becomes a border: solid, dashed, dotted or double.
- **Shared with the Calendar:** the kinds, the defaults and the pattern CSS live in one module, `components/eventlist/showas.ts` and its SCSS partial, so the Calendar's availability part uses the same ones.

## 7. Time zones

- **`timeZone`:** the starting display zone, an IANA name or `"local"`. It defaults to `"local"`, the zone the browser reports. It sets the main times, the day groups and the day headers.
- **Any zone:** the header carries a compact TimezonePicker (`compact: true`), which lists every zone the browser knows.
  - It is on by default. `zonePicker: false` hides it.
  - If it is on and `createTimezonePicker` is not on the page, the factory throws an error that says so.
- **`quickZones`:** an optional one-click row beside the picker, such as `Local · PST · UTC`. Each entry is `{ zone, label? }`.
  - "Local" is always the first entry.
  - Choosing in the row or the picker updates the other. The row shows the display zone as pressed when it is one of its zones.
- **Switching** by either control calls `setTimeZone`. The list regroups the days, keeps the same event in view and fires `timeZoneChange`.
- **`hintZones`:** the zones the app's settings configure, each `{ zone, label? }`. `setHintZones` changes them.
  - They draw as `PST 9:00 · EST 12:00 · UTC 17:00`.
  - Without `label`, a hint takes the zone's short name for that date from `Intl`, so it reads PST in January and PDT in July.
  - When a hint's date differs from the display date, it adds the day, such as `UTC 01:00 Sun`.
  - A span shows as a range, such as `EST 12:00–13:30`.
  - The display zone is never repeated as a hint.
  - All-day events take no hints.
- **The event's own zone** shows as one more hint, marked as the event's zone, when it is not the display zone and not already a hint.
- **Where hints sit:** on a second small, muted line under the time in rows, on the time line in cards, and beside the dot in the rail.

## 8. Interaction

### 8.1 Pointer and touch

- A click on an event opens it and fires `open`.
- The chevron expands it. The check box selects it. Shift+click selects a range.
- The ⋯ button and a right-click open a ContextMenu with the event's actions. An action fires `action`.
- Under a coarse pointer every target is 44 px (`TOUCH_EXPERIENCE.md`).

### 8.2 Keyboard

- One event is in the Tab order at a time (roving `tabindex`).

| Key | Action |
|---|---|
| `ArrowUp`, `ArrowDown` | Move between events |
| `Home`, `End` | The first and the last loaded event |
| `PageUp`, `PageDown` | Move one screen |
| `Enter` | Open the event, `open` |
| `ArrowRight`, `ArrowLeft` | Expand and collapse |
| `Tab` | Into the focused event's buttons, then out of the list |
| `Space` | With `selectable`, select or clear the event. Otherwise expand and collapse |
| `Shift+ArrowUp`, `Shift+ArrowDown` | With `selectable`, extend the selection |
| `Ctrl+A`, `Cmd+A` | With `selectable`, select every loaded event that matches the filter |
| `Escape` | Clear the selection |

- `keyBindings` remaps these keys, as in TimezonePicker.
- The keydown handler starts with `if (typeof e.key !== "string") { return; }` and logs through `logTrace`.

### 8.3 Selection

- `selectable` turns it on, with check boxes and `bulkActions`, each an `EventListAction`.
- Selection is kept by id. A filter change keeps it, and the bar says "5 selected, 2 hidden by the filter". A removed event leaves the selection.
- `selectionChange` fires on each change. A bulk action fires `bulkAction` with the action id and the ids.

## 9. API

### 9.1 Factory

`createEventList(container: string | HTMLElement, options: EventListOptions): EventListHandle`. This is the container-first form of ADR-144.

### 9.2 Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `events` | `EventListEvent[]` | `[]` | Giving both `events` and `query` throws |
| `types` | `EventListType[]` | `[]` | |
| `statuses` | `EventListStatus[]` | `[]` | |
| `showAsKinds` | `EventListShowAsKind[]` | The four in section 6.2 | |
| `views` | `("rows" \| "cards" \| "rail")[]` | `["rows"]` | |
| `view` | `"rows" \| "cards" \| "rail"` | The first of `views` | |
| `groupBy` | `string` | `"day"` | |
| `groupChoices` | `string[]` | None | Shows the group choice |
| `order` | `"ascending" \| "descending"` | `"ascending"` | |
| `timeZone` | `string` | `"local"` | |
| `zonePicker` | `boolean` | `true` | |
| `quickZones` | `{ zone, label? }[]` | None | |
| `hintZones` | `{ zone, label? }[]` | `[]` | |
| `facets` | `EventListFacet[]` | `[]` | No facets shows only the search |
| `search` | `boolean` | `true` | Shows the SearchBox |
| `filters` | `EventListFilters` | None | The starting filters |
| `query` | `(request: EventListQuery) => Promise<EventListPage>` | None | Host only |
| `autoLoad` | `boolean` | `false` | |
| `colorStyle` | `"bar" \| "tint" \| "both"` | `"bar"` | |
| `selectable` | `boolean` | `false` | |
| `bulkActions` | `EventListAction[]` | `[]` | |
| `renderContent` | `(event, element) => void` | None | Host only. Called once, when the card first draws |
| `height` | `string` | None | A CSS length. Without it, the list fills its container |
| `locale` | `string` | The browser's | |
| `ariaLabel` | `string` | `"Events"` | |
| `cssClass` | `string` | None | |
| `keyBindings` | `Partial<Record<string, string>>` | None | |
| `onOpen`, `onAction`, `onBulkAction`, `onSelectionChange`, `onQueryChange`, `onTimeZoneChange` | callbacks | None | Each also reaches `on()`, section 11 |

### 9.3 Handle

| Method | What it does |
|---|---|
| `setEvents(events)` | Replaces all events. Throws with `query` |
| `addEvents(events)` | Adds events, section 5.6 |
| `updateEvent(id, patch)` | Changes the fields of one event. Throws for an unknown `id` |
| `removeEvent(id)` | Removes one event. Throws for an unknown `id` |
| `getEvents()` | Returns a copy of the events held |
| `setView(view)`, `setGroupBy(groupBy)`, `setOrder(order)` | As the options |
| `setFilters(filters)`, `getFilters()` | As the filter bar |
| `setTimeZone(zone)`, `setHintZones(zones)` | Section 7 |
| `getSelection()`, `setSelection(ids)` | Section 8.3 |
| `scrollToEvent(id)` | Scrolls the event into view and focuses it |
| `reload()` | Sends the current query again, with `query` |
| `setData`, `on`, `getState`, `setState` | The Surface contract, section 11 |
| `destroy()` | Removes all DOM, listeners, observers, timers and the child components. Safe to call twice |

## 10. Theme, accessibility and logging

- **Structure:**
  - The list is an ARIA grid with one column and `aria-label`. Each event is a row, and each group header is a row with a `rowheader`.
  - Rows carry `aria-rowindex`, and the grid carries `aria-rowcount`, which is `-1` while more pages exist.
  - Rows carry `aria-expanded`, and `aria-selected` with `selectable`. The grid carries `aria-multiselectable` with `selectable`.
  - The sticky copy of a group header is `aria-hidden`. The real header stays in the flow.
  - Each time is a `<time datetime>`. Each hint's accessible name has the full zone, such as "Pacific Standard Time, 9:00".
- **Announcements:** one polite live region reports "12 events" after a filter change, "3 new events", "Loading more events", "Time zone changed to Asia/Kolkata", and errors.
- **Motion:** with `prefers-reduced-motion`, jumps to an event do not animate.
- **Theme:** colors come from theme tokens, so dark mode needs no extra rules. Class names start with `evl-`.
- **Logging,** through `createLogUtility` with the `[EventList]` prefix, as VerticalTimeline does:
  - **Info:** create and destroy, with the options that shape the list.
  - **Debug:** changes of view, group, order, zone and filters, each page request with its cursor, and each live add, change and remove with its ids.
  - **Trace:** each query's load time, each redraw's time, the counts of events held and drawn, and each key handler.
  - **Warn:** a rejected `query`, and a `renderContent` that throws. That card's content area stays empty, and the rest of the list draws.
- **Analytics:** the repo has no analytics channel, so the host's events serve for it.

## 11. Canvas and agents

- **Manifest:** `eventlist.manifest.ts`, at the `surface` level.
  - `setData` takes `events`.
  - The channels are `open`, `action`, `bulkAction`, `selectionChange`, `queryChange` and `timeZoneChange`.
  - `stateKeys` is `["view", "groupBy", "order", "timeZone", "filters"]`. `setState(getState())` round-trips.
- **Host-only options:** `query` and `renderContent`. Each says why in its JSDoc. Every other option is visible to the protocol and has JSDoc on its own line.
- **When agents choose it:**
  - `agent.useWhen`: events of any kind in time order, such as agendas, histories, incident logs and release lists.
  - `agent.avoidWhen`: "who did what" logs (use ActivityFeed), processes and roadmaps (use VerticalTimeline), and time on an axis (use Timeline).
- **Catalog:** the component appears in `dist/a2ui/catalog/v1.json`, and the catalog baseline is rewritten and committed.
- **Scrolling:** the list has one scroll region (ADR-145). The README says that canvas marks on it are tied to this structure.

## 12. Ribbon

The Ribbon does not need a version of this component. A list is not a toolbar control.

## 13. Tests

- **Unit tests (`eventlist.test.ts`):**
  - Parsing of each time form, and each error in section 3.
  - Local search, with case and accents, and the facet rules of section 5.2.
  - Day groups in several zones, spans that cross midnight, and a day that changes to or from daylight saving time.
  - Hint labels, the added day, ranges, and no hint for the display zone or for all-day events.
  - Color from the event and from the type, each `colorStyle`, and each default `showAs` kind.
  - The abort of an older query, paging with `next`, and "Try again".
  - Scroll anchoring and the "N new events" bar.
  - Selection kept across a filter change, and removed with its event.
  - Each key in section 8.2.
  - The rail rules of section 4.4.
  - That `destroy()` removes everything.
- **Browser tests (Playwright):**
  - The three views.
  - Virtual rendering of 10,000 events draws fewer than 100 rows.
  - Measured heights after an event expands and after a content area grows.
  - Sticky group headers.
  - The TimezonePicker and the quick zones regroup the days.
  - Forced colors.
  - 44 px targets under a coarse pointer.
  - Rendered contrast in both themes.
- **Required checks:**
  - The conformance suite.
  - The A2UI catalog render test.
  - A gesture test in `tests/a2ui-components/` for `open`.

## 14. Deliverables

- In `components/eventlist/`:
  - `eventlist.ts`
  - `eventlist.scss`
  - `showas.ts` and its SCSS partial
  - `eventlist.manifest.ts`
  - `eventlist.conformance.ts`
  - `eventlist.test.ts`
  - `README.md`
- `demo/components/eventlist.html`, with an agenda in rows, a release history in cards, a day rail with `showAs` and hints, and a list fed by a mocked `query` with paging.
- The Component Studio entry, the Layout Studio stencil, and the rows in `docs/COMPONENT_REFERENCE.md`, `docs/AGENT_QUICK_REF.md` and `demo/index.html`.
- The agentknowledge entries.
- A line in `CHANGELOG.md`.

## 15. Out of scope

- Calendar grids and the rest of the Calendar, which are the five later parts.
- Editing events in the list. The host opens its own editor on `open`.
- A grid of cards in more than one column.
- A picker for people to set their own hint zones. The app's settings do that.
- Repeating events expanded from a rule. The host sends each occurrence.
