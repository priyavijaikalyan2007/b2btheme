<!-- AGENT: Documentation for the ResponderRoster component: usage, API, roles, responders and accessibility. Spec: specs/incidentheader.prd.md. -->

# ResponderRoster

An incident's roles and the people asked to respond. Each role, such as incident commander, is a ControlLock, so the person can take it, release it or ask for it. Each responder shows as a PersonChip with their answer: requested, accepted, declined or no answer, and the time since they were asked. A responder who declined or did not answer can be asked again.

The host decides every change, and answers with `updateRole` and `updateResponder`. It sits beside IncidentHeader, or under it on a narrow screen.

## Quick Start

Each role is a ControlLock and each person a PersonChip, so load them first.

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/personchip/personchip.css">
<link rel="stylesheet" href="components/controllock/controllock.css">
<link rel="stylesheet" href="components/responderroster/responderroster.css">

<div id="incident-roster"></div>
<script src="components/personchip/personchip.js"></script>
<script src="components/controllock/controllock.js"></script>
<script src="components/responderroster/responderroster.js"></script>
<script>
    const roster = createResponderRoster("incident-roster", {
        me: { id: user.id, name: user.name },
        roles: [
            { id: "ic", label: "Incident commander", holder: incident.commander, allowTakeOver: true },
            { id: "comms", label: "Communications lead", holder: null },
        ],
        responders: incident.pages.map((p) => ({
            id: p.id, person: p.person, status: p.status, requestedAt: new Date(p.requestedAt),
        })),
        onRoleAction: async ({ role, action }) =>
        {
            const result = await api.post(`/incidents/${incident.id}/roles/${role}`, { action });
            roster.updateRole(role, { holder: result.holder, request: result.request });
        },
        onRequestAgain: (id) => api.post(`/incidents/${incident.id}/pages/${id}/repeat`),
    });

    socket.on("page", (p) => roster.updateResponder(p.id, { status: p.status }));
</script>
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `me` | `ControlLockPerson` | required | The person using the page. |
| `roles` | `IncidentRole[]` | none | `{ id, label, holder, request, allowTakeOver }`, each shown as a ControlLock. |
| `responders` | `IncidentResponder[]` | none | `{ id, person, status, requestedAt }`. |
| `label` | `string` | "Roles and responders" | The region's name. |
| `locale` | `string` | the browser's | The locale for the times. |
| `labels` | `object` | English | The words, so a host can translate them. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onRoleAction` | `({ role, action }) => void \| Promise` | none | Asks the host to act on a role. A promise keeps the role's buttons busy. |
| `onRequestAgain` | `(id) => void` | none | Asks the host to page a responder again. |

A person is `{ id, name, avatarUrl?, email?, role?, status? }`, as for ControlLock.

`createResponderRoster` throws when the container is missing, when `me` or a person has no id or name, when a role has no id or label, when two roles or two responders share an id, when a status is not known, when `requestedAt` is not a valid `Date`, or when ControlLock or PersonChip is not loaded.

## Responders

| `status` | Shown as | Request again |
|----------|----------|---------------|
| `"requested"` | An hourglass and "Requested" | No |
| `"accepted"` | A green check and "Accepted" | No |
| `"declined"` | A red cross and "Declined" | Yes |
| `"noAnswer"` | A phone and "No answer" | Yes |

The time since the request reads "asked 4 minutes ago", in the locale's words, and refreshes once a minute.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `updateRole(id, partial)` | `void` | Applies the host's outcome for a role: `holder` or `request`. An unknown id throws. |
| `updateResponder(id, partial)` | `void` | Changes one responder. A new answer is announced. An unknown id throws. |
| `setResponders(responders)` | `void` | Replaces the responders, with no announcement. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the roster, its locks and chips, and stops the refresh. A second call does nothing. |
| `on("roleAction" \| "requestAgain", handler)` | unsubscribe | The handler receives `{ role, action }` or `{ id }`. |
| `getState()` / `setState(state)` | | ResponderRoster keeps no view state, so these are empty. |

## Keyboard

The buttons are native buttons, reached with `Tab` and pressed with `Enter` or `Space`. When a responder's Request again goes away, the focus moves to the responder's row.

## Agent catalog

It is `ResponderRoster` in the A2UI and MCP Apps catalog, at `surface` conformance, with the `roleAction` and `requestAgain` events. ControlLock and PersonChip are declared dependencies, so the adapter loads them. The callbacks and `cssClass` are host-only.

## Accessibility

- The roster is a `role="region"` with a list of roles and a list of responders, each named.
- Each Request again button is named with the person, such as "Request again: Kim Park".
- A new answer is announced, such as "Sam Lee: Accepted". A refreshed time is not.

## Ribbon

No Ribbon version. A Ribbon holds commands and settings for a document, not the people on an incident.
