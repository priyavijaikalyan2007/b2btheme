<!-- AGENT: Spec for ControlLock, MASTER_COMPONENT_LIST.md 31.2.10. Read before changing components/controllock/. -->

# ControlLock: who holds control of a shared thing

**Date**: 2026-12-17
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.10, accepted by the owner on 15 December 2026. The owner decided on 17 December 2026 to build it before 31.5.4 Incident Header and Responder Roster, which holds each incident role through it.

## 1. Summary

A small control that shows who holds control of one shared thing, and lets the person take it, release it or ask for it. The thing can be an edit lock on a policy or a diagram, an incident role such as incident commander, or the control of a remote session.

The host owns who holds control. Each button asks the host, and the host answers by updating the control. So two people never both see that they hold it. The holder shows as a PersonChip (20.6). No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| C1 | `createControlLock(containerId, options)` returns a handle. It is container-first. |
| C2 | `label` names what is held, such as "Incident commander" or "Editing". `me` is the person using the page. `holder` is the person who holds control, or `null` when it is free. A person is `{ id, name, avatarUrl, email, role, status }`, and only `id` and `name` are required. |
| C3 | The state comes from those. It is `free` when there is no holder, `mine` when the holder is `me`, and `other` when someone else holds it. `request` is a pending request, `{ by }`. A request by `me` makes the state `requested`. A request by someone else, while I hold control, is shown to me to answer. |
| C4 | The buttons follow the state. `free` has Take. `mine` has Release, and Hand over and Keep when someone has asked. `other` has Request, and Take over when `allowTakeOver` is true. `requested` has Cancel request. |
| C5 | Each button calls `onAction(action)` with `"take"`, `"release"`, `"request"`, `"cancel"`, `"handOver"`, `"keep"` or `"takeOver"`, and sends the `action` event. The control does not change the holder itself. The host does the work and calls `update({ holder, request })` with the outcome. When `onAction` returns a promise, the buttons are busy until it settles. A rejected promise leaves the control as it was, and is logged as a warning, so the host shows its own error. |
| C6 | `reason` is an optional line under the holder, such as "Editing in the London office". |
| C7 | A change of holder is announced through a polite live region, such as "Incident commander: Sam Lee holds it now", "you hold it now" or "nobody holds it now". A new request for me is announced as "Sam Lee asks for Incident commander". The holder at creation is not announced. |
| C8 | The holder is a small PersonChip, so PersonChip is a declared dependency, and the factory throws without it. A free control shows an open lock and the word "Free". A held one shows a closed lock, and "You" next to the chip when it is mine. |
| C9 | `update(partial)` changes `holder`, `request` or `reason`. `getHolder()` and `getStatus()` return the holder and the state. |
| C10 | In the agent catalog it is a `surface`, with the `action` event, `{ action }`, and no state. `onAction` and `cssClass` are host-only. |
| C11 | The words come from `labels`, so a host can translate them. |

## 3. API

```ts
export type ControlLockStatus = "free" | "mine" | "other" | "requested";
export type ControlLockAction = "take" | "release" | "request" | "cancel" | "handOver" | "keep" | "takeOver";

export interface ControlLockPerson
{
    id: string;
    name: string;
    avatarUrl?: string;
    email?: string;
    role?: string;
    status?: "online" | "offline" | "busy" | "away";
}

export interface ControlLockOptions
{
    label: string;
    me: ControlLockPerson;
    holder?: ControlLockPerson | null;
    request?: { by: ControlLockPerson } | null;
    reason?: string;
    allowTakeOver?: boolean;
    labels?: ControlLockLabels;
    cssClass?: string;
    onAction?: (action: ControlLockAction) => void | Promise<unknown>;
}

export interface ControlLockHandle
{
    update(partial: { holder?: ControlLockPerson | null; request?: { by: ControlLockPerson } | null; reason?: string }): void;
    getHolder(): ControlLockPerson | null;
    getStatus(): ControlLockStatus;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createControlLock` throws when the container is missing, when `label` is empty, when `me`, the holder or the requester has no `id` or `name`, or when PersonChip is not loaded.

## 4. Behaviour

**Structure.** The control is a `role="group"` named by its label. The buttons are native buttons. A busy button has `aria-disabled="true"`, so it keeps its focus.

**Focus.** The buttons change with the state. When the focused button goes away, the focus moves to the first button that is left, or to the group, so it is never lost.

**Safety.** No `innerHTML`. Text is set as text, and the chip is PersonChip's.

**Observability.** It logs each action and each change of holder at debug level, and each `update` at trace level.

**Motion.** None.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `surface` conformance with the `action` event. The agent's `useWhen` is "who holds control of a shared thing, such as an edit lock or an incident role, with take, release and request". Its `avoidWhen` points to PersonChip to show a person with no control, and to StatusBadge for a status.

## 6. Ribbon

No Ribbon version. A host can put Take and Release on a Ribbon as plain buttons, as a document check-out does. The holder belongs on the page, next to the thing that is held.

## 7. Deliverables

- `components/controllock/`: `controllock.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks, and the missing PersonChip;
  - each state, with its buttons, icon and words;
  - each action, the event, and no change of holder from a press;
  - a busy button while the promise is pending, and a rejection;
  - an incoming request, Hand over and Keep;
  - the announcements, and none at creation;
  - the focus when a button goes away;
  - `update`, `getHolder` and `getStatus`;
  - an idempotent `destroy`, and the surface contract.
- A demo page, registered in `demo/index.html`. It shows an edit lock passed between two people by a made-up host, an incident role with take over, a pending request, and the dark theme.
- Playwright tests: take and release through a host, a request answered with Hand over, the announcement, and the catalog render.
- A Layout Studio stencil, a DiagramEngine embed entry and a Component Studio entry. It has no keys beyond Tab, Enter and Space, so it needs no KEYBOARD.md section.
- The records, as for SlaTimer.

## 8. Not in scope

- Holding the lock. The host's server decides who holds it, and for how long.
- A time limit on a hold. A host that wants one releases the hold itself.
