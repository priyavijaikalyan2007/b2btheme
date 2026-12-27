<!-- AGENT: PRD specification for the Notification Center (Bell) component (MASTER_COMPONENT_LIST §17.1). -->

# Notification Center (In-App Bell) — PRD

## 1. Overview

Aggregated notification panel with categories (mentions, system alerts, task assignments), read/unread state, filtering, and deep-link to the source record. Triggered by a bell icon with unread badge.

**MASTER_COMPONENT_LIST §17.1** | **ADR-043**

## 2. Use Cases

- @mention alerts in collaborative apps
- Report-ready / export-complete notifications
- Approval requests and workflow triggers
- System health warnings and service incidents
- Task assignment and status change alerts

## 3. References

- Facebook/LinkedIn notification bell
- Slack notification panel
- Jira notification center
- GitHub notification inbox

## 4. Functional Requirements

### 4.1 Bell Trigger
- Bell icon button with unread count badge (hides when 0)
- Badge shows count up to 99, then "99+"
- Animated pulse on new notification arrival

### 4.2 Panel
- Slide-out panel from right edge (position: fixed, z-index: 1070)
- Header: title, "Mark all read" button, close button
- Category filter tabs: All, Mentions, Alerts, Tasks (configurable)
- Scrollable notification list with virtual boundary (max-height)

### 4.3 Notification Items
- Avatar/icon, title, message (truncated), timestamp (relative)
- Read/unread visual state (bold + accent bar for unread)
- Click handler for deep-link navigation
- Dismiss (×) button per notification
- Group by date: Today, Yesterday, Earlier

### 4.4 Programmatic API
- `addNotification(notification)` — push a new notification
- `removeNotification(id)` — remove by ID
- `markRead(id)` / `markAllRead()` — toggle read state
- `getUnreadCount()` — return current unread count
- `setNotifications(notifications)` — replace all
- `getNotifications()` — return all notifications
- `open()` / `close()` / `toggle()` — panel visibility
- `setCategories(categories)` — configure filter tabs
- `destroy()` — clean up

### 4.5 Size Variants
- `sm` / `md` (default) / `lg`

### 4.6 Keyboard
- `Enter` / `Space` — toggle panel from bell
- `Escape` — close panel
- `Arrow Up/Down` — navigate notifications
- `Delete` — dismiss focused notification

## 5. Non-Functional Requirements

- Accessibility: `aria-label` on bell, `role="region"` on panel, `aria-live="polite"` for count updates
- Performance: render up to 200 notifications without jank
- Security: `textContent` only, never `innerHTML` with user content

## 6. Status

| Phase | Status |
|-------|--------|
| PRD | Complete |
| TypeScript | Complete |
| SCSS | Complete |
| README | Complete |
| Demo | Complete |
| Build | Complete |
| Alerts and advice (section 7) | Complete |

## 7. Alerts and advice (31.3.1)

MASTER_COMPONENT_LIST 31.3.1 adds three kinds of message. An **alert** needs a person to act. A **notification** informs. **Advice** is the system's or an agent's suggestion, with actions. NotificationCenter keeps this light form, and 31.5.3 Alert Console is the full form for operations tools (31.7, decision 4).

Every change is additive. A host that passes no `kind` sees no change.

### 7.1 Decisions

The owner made N1 to N4 on 18 December 2026.

| # | Decision |
|---|----------|
| N1 | **No sound.** The component plays no audio, and there is no Silence action. 31.3.1's "silence its sound" is dropped. |
| N2 | **The host removes alerts.** Acknowledging only marks an alert. The component keeps no "cleared" state, and an alert has no dismiss button. The host calls `removeNotification` when the alert's cause has ended and a person has seen it. |
| N3 | **Alerts are pinned on top**, then advice, then notifications grouped by date as before. The bell keeps its unread badge and adds one count for each severity. |
| N4 | **Severity tones** come from Bootstrap, since 31.7 decision 5 rules out theme changes. Alarm is `danger` with an octagon, warning is `warning` with a triangle, and caution is `info` with a circle. The icon and the text say the severity too, so color is never the only sign. |
| N5 | `NotificationItem` gains `kind` (`"notification"`, `"alert"` or `"advice"`, default `"notification"`), `severity`, `acknowledged` and `shelvedUntil`. The last three are for alerts only. An item of an unknown kind, an alert with no known severity, and a severity, `acknowledged` or `shelvedUntil` on an item that is not an alert all throw. |
| N6 | **Alerts have no read state.** `getUnreadCount`, the unread badge and `markAllRead` count notifications and advice only. Acknowledgment takes the place of reading for an alert. A click on an alert still calls `onNotificationClick`. |
| N7 | **The alert order** is severity first (alarm, warning, caution), then unacknowledged before acknowledged, then newest first. |
| N8 | **Acknowledge**, one or all. Each unacknowledged alert has an Acknowledge button. The Alerts heading has Acknowledge all, which acknowledges each unacknowledged alert in the list shown. A shelved alert is not shown, so it stays unacknowledged. Both call `onAcknowledge(ids)` and emit `acknowledge` with the ids. An acknowledged alert stays, muted, with the word "Acknowledged". |
| N9 | **Shelve** hides an alert for a set time. The Shelve button shows the choices from `shelveMinutes`, default 15, 60 and 240. The alert leaves the list and the counts, and comes back at the end of the time, read out as it returns. A "Shelved" line under the alerts lists the shelved ones, each with its return time and an Unshelve button. Shelve and Unshelve call `onShelve(id, until)` and emit `shelve` with `{ id, until }`, where `until` is null for Unshelve. |
| N10 | **Advice** shows a sparkle icon by default, and Accept and Dismiss buttons. Accept removes the advice, calls `onAccept(item)` and emits `accept` with the item, less its `data`. Dismiss is the existing dismiss. |
| N11 | **The bell** shows a count chip for each severity that has unacknowledged, unshelved alerts, with the severity's icon. While any exist, the bell's name gives them, such as "Notifications, 2 alarms, 1 warning". With none, the name stays "Notifications". |
| N12 | **Announcements.** A new alarm is read out through an assertive live region, since it needs action now. A warning, a caution, advice and a notification use the existing polite region. |
| N13 | **The handle** gains `acknowledge(id)`, `acknowledgeAll()`, `shelve(id, minutes)`, `unshelve(id)` and `getAlertCounts()`. A host's own call does not call the callbacks or emit, since the host already knows. `acknowledge`, `shelve` and `unshelve` throw for an id that is not an alert here, and `shelve` throws for minutes that are not a positive number. |
| N14 | **The agent catalog** gains the `acknowledge`, `shelve` and `accept` events. The state stays empty (ADR-229): acknowledgment and shelving live on the items, which the host owns. |

### 7.2 Keyboard

The new buttons are in each row, so `Tab` reaches them. `Delete` dismisses a notification or advice, as before, and does nothing on an alert (N2).

### 7.3 Tests

- Unit: each decision above, the throws, the shelve timer with fake timers, and that an item with no `kind` renders as before.
- Browser, on the demo page: the severity chips on the bell, Acknowledge, Shelve with its return, and Accept on advice.
- A2UI: Acknowledge sends `onAcknowledge` with the ids.

## 8. Ribbon

No Ribbon version. The bell sits in a host's header or a status bar, not on a Ribbon.
