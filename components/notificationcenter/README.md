<!-- AGENT: Documentation for the Notification Center (Bell) component. -->

# Notification Center (In-App Bell)

Aggregated notification panel with bell trigger, unread badge, category filters, read/unread state, dismiss per item, date grouping, and deep-link navigation.

It also holds **alerts**, which need a person to act, and **advice**, a suggestion with Accept and Dismiss. See [Alerts and advice](#alerts-and-advice).

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/notificationcenter/notificationcenter.css` |
| JS | `components/notificationcenter/notificationcenter.js` |
| Types | `components/notificationcenter/notificationcenter.d.ts` |

## Requirements

- **Bootstrap CSS** — SCSS variables and utility classes
- **Bootstrap Icons** — bell icon, notification icons (`bi-*` classes)
- Does **not** require Bootstrap JS.

## Quick Start

```html
<link rel="stylesheet" href="components/notificationcenter/notificationcenter.css">
<script src="components/notificationcenter/notificationcenter.js"></script>
<script>
    var nc = createNotificationCenter({
        container: document.getElementById("bell-slot"),
        notifications: [
            { id: "1", title: "New comment", message: "Alice mentioned you", category: "mentions", timestamp: new Date() }
        ],
        categories: [
            { id: "mentions", label: "Mentions", icon: "bi-at" },
            { id: "alerts", label: "Alerts", icon: "bi-exclamation-triangle" }
        ],
        onNotificationClick: function(n) { console.log("Open:", n.id); }
    });

    // Push a new notification
    nc.addNotification({ id: "2", title: "Build complete", timestamp: new Date() });
</script>
```

## API

### `createNotificationCenter(options): NotificationCenterHandle`

### NotificationCenterOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `container` | `HTMLElement` | **required** | Mount target for bell trigger |
| `notifications` | `NotificationItem[]` | `[]` | Initial notifications |
| `categories` | `NotificationCategory[]` | `[]` | Filter tabs (auto-prepends "All") |
| `panelWidth` | `number` | `380` | Panel width in px |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Size variant |
| `cssClass` | `string` | — | Extra CSS class(es) on bell |
| `onNotificationClick` | `(n) => void` | — | Click callback for notification items |
| `onDismiss` | `(id) => void` | — | Callback when item is dismissed |
| `onUnreadCountChange` | `(count) => void` | — | Callback when unread count changes |
| `onMarkAllRead` | `() => void` | — | Callback when "Mark all read" is clicked |
| `emptyMessage` | `string` | `"No notifications"` | Empty state text |
| `shelveMinutes` | `number[]` | `[15, 60, 240]` | The lengths a person can shelve an alert for, in minutes |
| `onAcknowledge` | `(ids) => void` | — | A person acknowledged these alerts |
| `onShelve` | `(id, until) => void` | — | A person shelved an alert until a `Date`, or unshelved it, with `null` |
| `onAccept` | `(n) => void` | — | A person accepted a piece of advice, which then leaves the list |

### NotificationItem

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique identifier (required) |
| `title` | `string` | Notification title (required) |
| `message` | `string` | Detail message text |
| `category` | `string` | Category key for filtering |
| `icon` | `string` | Bootstrap Icons class |
| `avatarUrl` | `string` | Avatar image URL (alternative to icon) |
| `timestamp` | `string \| Date` | ISO string or Date (required) |
| `read` | `boolean` | Read state. Default: `false` |
| `data` | `unknown` | Arbitrary payload |
| `kind` | `"notification" \| "alert" \| "advice"` | The kind of message. Default: `"notification"` |
| `severity` | `"alarm" \| "warning" \| "caution"` | An alert's severity. Required for an alert, and only for an alert |
| `acknowledged` | `boolean` | Whether a person has acknowledged the alert. Only for an alert |
| `shelvedUntil` | `string \| Date` | The alert is hidden until this time. Only for an alert |

### NotificationCategory

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique key matching `NotificationItem.category` |
| `label` | `string` | Display label |
| `icon` | `string` | Bootstrap Icons class |

### NotificationCenterHandle

| Method | Returns | Description |
|--------|---------|-------------|
| `addNotification(n)` | `void` | Push a new notification (prepends to list) |
| `removeNotification(id)` | `void` | Remove by ID |
| `markRead(id)` | `void` | Mark single notification as read |
| `markAllRead()` | `void` | Mark all notifications as read |
| `getUnreadCount()` | `number` | Current unread count |
| `setNotifications(items)` | `void` | Replace all notifications |
| `getNotifications()` | `NotificationItem[]` | Return all notifications |
| `setCategories(cats)` | `void` | Replace category tabs |
| `open()` / `close()` / `toggle()` | `void` | Panel visibility |
| `getElement()` | `HTMLElement` | Return bell button element |
| `destroy()` | `void` | Tear down DOM and listeners |
| `acknowledge(id)` / `acknowledgeAll()` | `void` | Acknowledge one alert, or every unacknowledged alert that is not shelved |
| `shelve(id, minutes)` / `unshelve(id)` | `void` | Hide an alert for a number of minutes, or bring it back now |
| `getAlertCounts()` | `{ alarm, warning, caution }` | The unacknowledged alerts of each severity that are not shelved |
| `on(channel, handler)` | unsubscribe | `notificationClick`, `dismiss`, `markAllRead`, `acknowledge` (the ids), `shelve` (`{ id, until }`) or `accept` (the advice) |

## Alerts and advice

A notification informs. An **alert** needs a person to act, and **advice** is the system's or an agent's suggestion. A host that passes no `kind` sees no change.

```js
nc.addNotification({ id: "a1", kind: "alert", severity: "alarm", title: "Disk full on db-2",
    timestamp: new Date() });
nc.addNotification({ id: "v1", kind: "advice", title: "Scale web to 6 pods", timestamp: new Date() });
```

- **Pinned on top.** Alerts come first, most severe first, then unacknowledged before acknowledged, then newest first. Advice comes next, and then the notifications by date.
- **Severities.** Alarm, warning and caution use the `danger`, `warning` and `info` tones, each with its own icon. The row says the severity in words too.
- **The bell** keeps its unread badge and adds a count for each severity with unacknowledged alerts. Its name says them, such as "Notifications, 2 alarms, 1 warning".
- **Acknowledge**, one or all. An acknowledged alert stays, quieter, with the word "Acknowledged". Acknowledge all acknowledges each unacknowledged alert in the list shown.
- **The host removes alerts.** An alert has no dismiss button, and `Delete` does not remove it. The host calls `removeNotification` once the alert's cause has ended and a person has seen it.
- **Shelve** hides an alert for one of the `shelveMinutes`. It leaves the list and the counts, and comes back at the end of the time, read out as it returns. The **Shelved** line lists the shelved alerts, each with its return time and an Unshelve button.
- **No read state for alerts.** `getUnreadCount`, the unread badge and `markAllRead` count notifications and advice only.
- **Advice** shows a sparkle icon unless it has its own `icon`, with Accept and Dismiss buttons.
- **A host's own calls** to `acknowledge`, `shelve` and `unshelve` do not call the callbacks, since the host already knows.

`createNotificationCenter`, `addNotification` and `setNotifications` throw for an unknown `kind`, for an alert with no known `severity`, for a `severity`, `acknowledged` or `shelvedUntil` on an item that is not an alert, and for a `shelvedUntil` that is not a date. `acknowledge`, `shelve` and `unshelve` throw for an id that is not an alert, and `shelve` and `shelveMinutes` throw for a length that is not a positive number.

## Pointer and touch

- **A press outside** the panel closes it, from `pointerdown`, so a tap on blank space closes it in Safari on iOS too (`TOUCH_EXPERIENCE.md` section 9, item 1).
- **Targets.** Under a coarse pointer the bell, the close button, the tabs, **Mark all read** and each dismiss button are 44 px. Hover colors show only on a device with hover.
- **The dismiss button** shows on hover or focus with a mouse. On a device with no hover it shows always, so a finger can see what it taps.
- **The panel** fills the screen's height with `100dvh`, so its bottom stays above Safari's toolbar on iOS. The list keeps its scroll to itself at the end.

## Keyboard

| Key | Action |
|-----|--------|
| `Enter` / `Space` | Toggle panel from bell |
| `Escape` | Close panel |
| `Arrow Down` / `Arrow Up` | Navigate notification items |
| `Delete` | Dismiss focused notification or advice. An alert is not dismissed: the host removes it |
| `Tab` | Reach a row's buttons: Dismiss, Acknowledge, Shelve and its lengths, Unshelve, Accept |

## Accessibility

- Bell: `aria-label="Notifications"`, `aria-haspopup`, `aria-expanded`
- Panel: `role="region"`, `aria-label="Notification Center"`
- List: `role="list"`, items `role="listitem"`
- Live region: `aria-live="polite"` announces new notifications, advice, warnings and cautions
- An alarm is announced through an `aria-live="assertive"` region, since it needs action now
- Bell: while there are unacknowledged alerts, its name gives the count for each severity
- A key on a button in a row belongs to that button, so `Enter` on Dismiss dismisses (#345)
