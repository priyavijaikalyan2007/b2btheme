<!-- AGENT: Documentation for the IncidentHeader component: usage, API, clocks, sticky mode and accessibility. Spec: specs/incidentheader.prd.md. -->

# IncidentHeader

The top of an incident's page. It shows the incident's reference and title, its state, severity and priority, how long it has run, how long since the last status update, and the affected services, with the main actions.

The host decides every change. A choice from a menu or a press on a button asks the host, and the host answers with `update`. ResponderRoster shows the incident's roles and responders beside it.

## Quick Start

The clocks are a SlaTimer, the services Pills, and the menus ContextMenus, so load them first.

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/slatimer/slatimer.css">
<link rel="stylesheet" href="components/pill/pill.css">
<link rel="stylesheet" href="components/contextmenu/contextmenu.css">
<link rel="stylesheet" href="components/incidentheader/incidentheader.css">

<div id="incident-header"></div>
<script src="components/slatimer/slatimer.js"></script>
<script src="components/pill/pill.js"></script>
<script src="components/contextmenu/contextmenu.js"></script>
<script src="components/incidentheader/incidentheader.js"></script>
<script>
    const header = createIncidentHeader("incident-header", {
        reference: "INC-1042",
        title: "Checkout errors in eu-west",
        state: "investigating",
        severity: "sev1",
        priority: "p2",
        startedAt: new Date(incident.startedAt),
        lastUpdateAt: new Date(incident.lastUpdateAt),
        services: ["Checkout", "Payments"],
        actions: ["postUpdate", "escalate", "addResponders", "resolve"],
        sticky: true,
        onChange: async ({ field, value }) =>
        {
            await api.patch(`/incidents/${incident.id}`, { [field]: value });
            header.update({ [field]: value });
        },
        onAction: (action) => openActionForm(action),
    });
</script>
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | `string` | required | The incident's title. |
| `state` | `string` | required | The state's value, one of `stateChoices`. |
| `startedAt` | `Date` | required | When the incident began. |
| `reference` | `string` | none | The incident's reference, such as "INC-1042". |
| `headingLevel` | `number` | `1` | The heading level of the title, 1 to 6. |
| `severity` | `string` | none | The severity's value. Without it, no severity shows. |
| `priority` | `string` | none | The priority's value. Without it, no priority shows. |
| `stateChoices` | `IncidentChoice[]` | see below | The states, each `{ value, label, tone }`. |
| `severityChoices` | `IncidentChoice[]` | SEV1 to SEV4 | The severities, as `"sev1"` to `"sev4"`. |
| `priorityChoices` | `IncidentChoice[]` | P1 to P5 | The priorities, as `"p1"` to `"p5"`. |
| `editable` | `boolean` | `true` | Lets the person change the state, severity and priority from menus. |
| `lastUpdateAt` | `Date` | none | When the last status update was posted. Without it, the update clock is left out. |
| `updateEvery` | `number` | `30` | Minutes between status updates. |
| `resolvedAt` | `Date` | none | Stops the clock, shows "Resolved", and leaves out the update clock. |
| `services` | `string[]` | none | The affected services, each shown as a Pill. |
| `actions` | `IncidentAction[]` | all five | The buttons, in order: `"acknowledge"`, `"escalate"`, `"addResponders"`, `"postUpdate"` and `"resolve"`. The first is the primary button. |
| `sticky` | `boolean` | `false` | Keeps the header at the top as the page scrolls, shrunk to one line. |
| `stickyTop` | `number` | `0` | Where a sticky header stops, in pixels from the top, such as under an app bar. |
| `locale` | `string` | the browser's | The locale for the clocks. |
| `labels` | `object` | English | The words, so a host can translate them. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onChange` | `({ field, value }) => void` | none | Asks the host to change a field. |
| `onAction` | `(action) => void` | none | Asks the host to act. |

The default states are triggered, acknowledged, investigating, identified, monitoring and resolved. A tone is `"danger"`, `"warning"`, `"info"`, `"success"` or `"neutral"`. Each value shows its label too, so color is never the only sign.

`createIncidentHeader` throws when the container is missing, when `title` is empty, when a date is not a valid `Date`, when `updateEvery` is not more than 0, when the state, severity or priority is not one of its choices, when a choice list is empty or repeats a value, when an action is not known, when `headingLevel` is not 1 to 6, when `stickyTop` is negative, or when SlaTimer, Pill or ContextMenu is not loaded. It does not check the order of the dates.

## The clocks

The clocks are one SlaTimer. "Elapsed" counts from `startedAt`. "Since update" counts from `lastUpdateAt`, and an update is due `updateEvery` minutes later. Five minutes before, it shows "Update due", and after, "Update overdue", and each change is announced.

## Sticky

With `sticky: true` the header stays at the top as the page scrolls. Once the page has scrolled under it, it shrinks to one line: the reference, the title, the state, the severity and the elapsed time. A sticky element only sticks inside its parent, so the header's container becomes the sticky element, and a marker goes just before it. Place the container where the header should stay, such as at the top of the page's main region. An IntersectionObserver watches the marker, so no scroll handler runs. `destroy` gives the container back as it was. On a page with its own sticky app bar, pass the bar's height as `stickyTop`, so the header stops under it and shrinks at that line.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `update(partial)` | `void` | Applies the host's outcome, such as a new state or a new last update. A new state is announced. |
| `isCompact()` | `boolean` | True while the sticky header is shrunk to one line. |
| `getElement()` | `HTMLElement` | The `<header>` element. |
| `destroy()` | `void` | Removes the header, its clocks, pills and menu. A second call does nothing. |
| `on("change" \| "action", handler)` | unsubscribe | The handler receives `{ field, value }` or `{ action }`. |
| `getState()` / `setState(state)` | | IncidentHeader keeps no view state, so these are empty. |

## Keyboard

| Key | Action |
|-----|--------|
| `Enter` / `Space` on a field | Opens its menu, with the current value marked |
| `ArrowUp` / `ArrowDown` in the menu | Moves between the choices |
| `Enter` in the menu | Asks the host for that choice |
| `Escape` in the menu | Closes it, and the focus goes back to the field |

## Agent catalog

It is `IncidentHeader` in the A2UI and MCP Apps catalog, at `surface` conformance, with the `change` and `action` events. SlaTimer, Pill and ContextMenu are declared dependencies, so the adapter loads them. The callbacks and `cssClass` are host-only.

## Accessibility

- The header is a `<header>` named by the title, and the title is a real heading.
- Each field is a button named such as "State: Investigating", with `aria-haspopup="menu"` and `aria-expanded`. When not editable, the field name is read before its value.
- The services are a list named "Affected services".
- A new state is announced, such as "State: Identified".

## Ribbon

No Ribbon version. A Ribbon holds commands and settings for a document, and an incident's header is the page's own heading, with its actions beside it.
