# ActivityFeed

Social-style activity feed with date grouping, infinite scroll, real-time additions, and compact mode.

## Usage

```html
<link rel="stylesheet" href="components/activityfeed/activityfeed.css">
<script src="components/activityfeed/activityfeed.js"></script>
```

```javascript
const feed = createActivityFeed({
    events: [
        {
            id: "1",
            actor: { id: "u1", name: "Jane Doe" },
            action: "commented on",
            target: "Project Alpha",
            targetUrl: "/projects/alpha",
            timestamp: new Date(),
            eventType: "comment",
            content: "Looking great! Let's ship this week."
        }
    ],
    height: "400px",
    onLoadMore: async () => fetchMoreEvents(),
    onEventClick: (ev) => console.log("Clicked:", ev.id),
}, "my-container");
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `events` | `ActivityEvent[]` | `[]` | Initial events |
| `groupByDate` | `boolean` | `true` | Group by Today/Yesterday/This Week/Earlier |
| `showAvatars` | `boolean` | `true` | Show actor avatars |
| `compact` | `boolean` | `false` | Compact mode |
| `maxInitialEvents` | `number` | `20` | Max initial render |
| `height` | `string` | `"auto"` | Container height |
| `onLoadMore` | `() => Promise<ActivityEvent[]>` | - | Infinite scroll callback |
| `onEventClick` | `(ev) => void` | - | Event card click. Makes each card focusable, and `Enter` opens it |
| `onActorClick` | `(actor) => void` | - | Actor name click. Makes the name a button that `Enter` and `Space` open |
| `onTargetClick` | `(ev) => void` | - | Target link click. A target without a URL becomes a button that `Enter` and `Space` open |

## API

| Method | Description |
|--------|-------------|
| `show(containerId)` | Mount to container |
| `hide()` | Remove from DOM |
| `destroy()` | Full cleanup |
| `addEvent(ev)` | Prepend real-time event. Announces who did what to what |
| `addEvents(evs)` | Append events (pagination). Announces a count |
| `setEvents(evs)` | Replace all events |
| `getEvents()` | Get current events |
| `clear()` | Remove all events |
| `refresh()` | Re-render |
| `scrollToTop()` | Scroll to top |

## Accessibility

The feed mounts an `aria-live="polite"` `aria-atomic="true"` region, and
both methods that add activity write to it. `addEvent` announces the actor,
the verb and the target. `addEvents` announces a count rather than the
events, because `aria-atomic` makes the region read as a single utterance
and a bulk load would otherwise read the whole batch aloud.

Before 2026-10-21 the region was built and appended on every mount and
nothing ever wrote to it, so a screen-reader user was told nothing when new
activity arrived (UNUSED-1).

## Keyboard

| Key | Where | Action |
|-----|-------|--------|
| `Tab` | Feed | Moves to each focusable card, actor, target, Show more and Retry. |
| `Enter` | Card, with `onEventClick` | Opens the event, as a click does. |
| `Enter`, `Space` | Actor or target, with its callback | Opens it, as a click does. A target with a URL is a link. |

A key on an actor, a target or Show more inside a card does not also open the card. Before #301, no key opened a card, an actor or a target.

## Pointer and touch

- **Activation.** A tap or a click opens a card, an actor or a target, on the release.
- **Scroll.** A swipe on the feed scrolls the feed, and then the page. The feed does not hold the page's scroll, because a short feed would then stop the page (#304).
- **Hover.** Hover colors show only on a device with hover (section 9, item 10).
- **Targets.** Under a coarse pointer, the Retry button is 44 px (section 7). The actor, the target and Show more are words in a sentence, so they keep the size of the text.
- **No drag.** The feed has no drag and no context menu, so it needs no non-drag alternative.

## States

| State | What shows |
|-------|------------|
| Empty | The empty message, when there are no events. |
| Loading more | "Loading..." at the end of the feed, while `onLoadMore` runs. `aria-busy="true"` on the feed. |
| Load failed | "Failed to load." and a Retry button at the end of the feed. Retry calls `onLoadMore` again. Before #302, the button was cleared as soon as it was drawn. |
| End | Nothing more loads after `onLoadMore` returns no events. |

The feed has no `disabled` or read-only state. It changes no data.

## Event Types

| Type | Icon | Colour |
|------|------|--------|
| `comment` | bi-chat-left-text | Blue |
| `status_change` | bi-arrow-repeat | Purple |
| `assignment` | bi-person-plus | Teal |
| `creation` | bi-plus-circle | Green |
| `deletion` | bi-trash | Red |
| `upload` | bi-cloud-upload | Cyan |
| `custom` | bi-circle | Gray |
