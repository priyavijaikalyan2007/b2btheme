<!-- AGENT: Documentation for the ControlLock component: usage, API, states and accessibility. Spec: specs/controllock.prd.md. -->

# ControlLock

A small control that shows who holds control of one shared thing, and lets the person take it, release it or ask for it. The thing can be an edit lock on a policy or a diagram, an incident role such as incident commander, or the control of a remote session.

The host owns who holds control. Each button asks the host, and the host answers by updating the control. So two people never both see that they hold it. The holder shows as a PersonChip.

## Quick Start

The holder is a PersonChip, so load it first.

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/personchip/personchip.css">
<link rel="stylesheet" href="components/controllock/controllock.css">

<div id="policy-lock"></div>
<script src="components/personchip/personchip.js"></script>
<script src="components/controllock/controllock.js"></script>
<script>
    const lock = createControlLock("policy-lock", {
        label: "Editing",
        me: { id: user.id, name: user.name },
        holder: policy.lockedBy,            // a person, or null when it is free
        onAction: async (action) =>
        {
            const result = await api.post(`/policies/${policy.id}/lock`, { action });
            lock.update({ holder: result.holder, request: result.request });
        },
    });

    // When the server says someone else took it.
    socket.on("lock", (state) => lock.update({ holder: state.holder, request: state.request }));
</script>
```

## States

| Status | When | Shown as | Buttons |
|--------|------|----------|---------|
| `free` | No holder | An open lock and "Free" | Take |
| `mine` | The holder is `me` | A closed lock, my chip and "You" | Release, and Hand over and Keep when someone has asked |
| `other` | Someone else holds it | A closed lock and their chip | Request, and Take over with `allowTakeOver` |
| `requested` | Someone else holds it, and I asked | An hourglass, their chip and "You asked Sam Lee for control" | Cancel request, and Take over with `allowTakeOver` |

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | What is held, such as "Incident commander" or "Editing". |
| `me` | `ControlLockPerson` | required | The person using the page. |
| `holder` | `ControlLockPerson \| null` | `null` | The person who holds control, or `null` when it is free. |
| `request` | `{ by } \| null` | `null` | A pending request for control. |
| `reason` | `string` | none | A line under the holder, such as "Editing in the London office". |
| `allowTakeOver` | `boolean` | `false` | Offers Take over when someone else holds control. |
| `labels` | `object` | English | The words, so a host can translate them. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onAction` | `(action) => void \| Promise` | none | Asks the host to act. A promise keeps the buttons busy until it settles. |

A person is `{ id, name, avatarUrl?, email?, role?, status? }`. Only `id` and `name` are required. `status` is the presence dot on the chip.

`createControlLock` throws when the container is missing, when `label` is empty, when `me`, the holder or the requester has no `id` or `name`, or when PersonChip is not loaded.

## Actions

| Action | Button | What the host does |
|--------|--------|--------------------|
| `"take"` | Take | Makes `me` the holder, if it is still free |
| `"release"` | Release | Frees it |
| `"request"` | Request | Records a request by `me` and tells the holder |
| `"cancel"` | Cancel request | Drops the request by `me` |
| `"handOver"` | Hand over | Makes the requester the holder |
| `"keep"` | Keep | Declines the request |
| `"takeOver"` | Take over | Makes `me` the holder, from someone else |

A press never changes the holder by itself. The host does the work, then calls `update` with the outcome. A rejected promise leaves the control as it was, and is logged as a warning, so the host shows its own error.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `update(partial)` | `void` | Applies the host's outcome: `holder`, `request` or `reason`. |
| `getHolder()` | `ControlLockPerson \| null` | The holder. |
| `getStatus()` | `"free" \| "mine" \| "other" \| "requested"` | The state. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the control and its chips. A second call does nothing. |
| `on("action", handler)` | unsubscribe | The handler receives `{ action }`. |
| `getState()` / `setState(state)` | | ControlLock keeps no view state, so these are empty. |

## Keyboard

The buttons are native buttons, reached with `Tab` and pressed with `Enter` or `Space`. When an update removes the focused button, the focus moves to the same action if it is still there, else to the first button, else to the group.

## Agent catalog

It is `ControlLock` in the A2UI and MCP Apps catalog, at `surface` conformance. A press sends the `action` event with `{ action }`. PersonChip is a declared dependency, so the adapter loads it. `onAction` and `cssClass` are host-only.

## Accessibility

- The control is a `role="group"` named by its label.
- A new holder is announced, such as "Incident commander: Sam Lee holds it now", and so is a new request for me. The holder when the control is created is not announced.
- A busy button has `aria-disabled="true"`, so it keeps its focus.

## Ribbon

No Ribbon version. A host can put Take and Release on a Ribbon as plain buttons, as a document check-out does. The holder belongs on the page, next to the thing that is held.
