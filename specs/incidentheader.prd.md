<!-- AGENT: Spec for IncidentHeader and ResponderRoster, MASTER_COMPONENT_LIST.md 31.5.4. Read before changing components/incidentheader/ or components/responderroster/. -->

# IncidentHeader and ResponderRoster: the top of an incident's page

**Date**: 2026-12-17
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.5.4, accepted by the owner on 15 December 2026. Its two clocks are SlaTimer (22.3.2) and its roles are ControlLock (31.2.10), both built first, as the owner chose on 17 December 2026.

## 1. Summary

The header is the top of an incident's page. It shows the incident's title, state, severity and priority, how long it has run, how long since the last status update, and the affected services, with the main actions. The roster sits beside it, or under it on a narrow screen. It shows the incident's roles, such as incident commander, and the people asked to respond, with their answers.

Both are built from components the library has. The two clocks are one SlaTimer. The services are Pills. The state, severity and priority menus are ContextMenus. Each role is a ControlLock, and each person is a PersonChip. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| H1 | Two components in two folders, as the library has one factory per folder. `createIncidentHeader(containerId, options)` and `createResponderRoster(containerId, options)`. A host can place the roster beside the header, under it, or in a side panel. |
| H2 | The header shows `reference`, such as "INC-1042", and `title`, then the state, the severity and the priority, then the clocks, the services and the actions. |
| H3 | `state`, `severity` and `priority` are each a value from a list of choices. Each list has a default: the states triggered, acknowledged, investigating, identified, monitoring and resolved; the severities SEV1 to SEV4; and the priorities P1 to P5. A host can pass its own list, as `{ value, label, tone }`, where `tone` is `danger`, `warning`, `info`, `success` or `neutral`. Each value shows as a colored button with its label, so color is never the only sign. |
| H4 | A press on the state, severity or priority opens a ContextMenu of its choices, with the current one marked. A choice calls `onChange({ field, value })` and sends the `change` event. The header does not change itself. The host decides and calls `update`. `editable: false` shows the three as plain labels. |
| H5 | The clocks are one inline SlaTimer with two timers: the time since `startedAt`, and the time since `lastUpdateAt`. The second has a due time `updateEvery` minutes after the last update, 30 by default, and warns 5 minutes before it, so the header says when a status update is due. Its words are the header's: "Update due" for the warning and "Update overdue" when it is late, not SlaTimer's "Warning" and "Breached". Without `lastUpdateAt`, the second clock is left out. `resolvedAt` stops both clocks, whatever the state is called, since a host can name its own states. |
| H6 | `services` is a list of names, each shown as a small Pill. |
| H7 | `actions` lists the buttons: `"acknowledge"`, `"escalate"`, `"addResponders"`, `"postUpdate"` and `"resolve"`, in that order by default. The host passes the ones that fit the state, such as no Acknowledge once acknowledged. A press calls `onAction(action)` and sends the `action` event. The first action is the primary button. |
| H8 | `sticky: true` keeps the header at the top as the page scrolls. Once the full header has scrolled under the top, it shrinks to one line: the reference, the title, the state, the severity and the time since the start. A sticky element only sticks inside its parent, so the container itself becomes sticky, and the marker goes just before it. An IntersectionObserver watches the marker, so no scroll handler runs. `stickyTop`, in pixels, is where the header stops, such as under an app bar, and the marker is measured against that line. |
| H9 | The roster's `roles` are `{ id, label, holder, request, allowTakeOver }`. Each is a ControlLock for `me`. A press calls `onRoleAction({ role, action })` and sends the `roleAction` event. The host calls `updateRole(id, partial)` with the outcome. |
| H10 | The roster's `responders` are `{ id, person, status, requestedAt }`. `status` is `requested`, `accepted`, `declined` or `noAnswer`, each with an icon and a word. The row shows the time since the request, such as "4 minutes ago", through `Intl.RelativeTimeFormat`, refreshed once a minute. A declined or unanswered responder has Request again, which calls `onRequestAgain(id)` and sends the `requestAgain` event. |
| H11 | A change of a responder's status through `updateResponder` is announced, such as "Sam Lee accepted". A change of the header's state is announced, such as "State: Identified". Nothing is announced at creation. |
| H12 | In the agent catalog both are `surface` components with their events and no state. The callbacks and `cssClass` are host-only. The header declares SlaTimer, Pill and ContextMenu as dependencies, and the roster declares ControlLock and PersonChip. |
| H13 | The words come from `labels`, so a host can translate them. |

## 3. API

```ts
export type IncidentTone = "danger" | "warning" | "info" | "success" | "neutral";
export interface IncidentChoice { value: string; label: string; tone?: IncidentTone; }
export type IncidentField = "state" | "severity" | "priority";
export type IncidentAction = "acknowledge" | "escalate" | "addResponders" | "postUpdate" | "resolve";

export interface IncidentHeaderOptions
{
    reference?: string;
    title: string;
    state: string;
    severity?: string;
    priority?: string;
    stateChoices?: IncidentChoice[];
    severityChoices?: IncidentChoice[];
    priorityChoices?: IncidentChoice[];
    editable?: boolean;
    startedAt: Date;
    lastUpdateAt?: Date;
    updateEvery?: number;
    resolvedAt?: Date;
    services?: string[];
    actions?: IncidentAction[];
    sticky?: boolean;
    stickyTop?: number;
    locale?: string;
    labels?: IncidentHeaderLabels;
    cssClass?: string;
    onChange?: (change: { field: IncidentField; value: string }) => void;
    onAction?: (action: IncidentAction) => void;
}

export interface IncidentHeaderHandle
{
    update(partial: Partial<Omit<IncidentHeaderOptions, "labels" | "cssClass" | "onChange" | "onAction" | "locale">>): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}

export type ResponderStatus = "requested" | "accepted" | "declined" | "noAnswer";

export interface IncidentRole
{
    id: string;
    label: string;
    holder?: ControlLockPerson | null;
    request?: { by: ControlLockPerson } | null;
    allowTakeOver?: boolean;
}

export interface IncidentResponder
{
    id: string;
    person: ControlLockPerson;
    status: ResponderStatus;
    requestedAt: Date;
}

export interface ResponderRosterOptions
{
    label?: string;
    me: ControlLockPerson;
    roles?: IncidentRole[];
    responders?: IncidentResponder[];
    locale?: string;
    labels?: ResponderRosterLabels;
    cssClass?: string;
    onRoleAction?: (change: { role: string; action: ControlLockAction }) => void | Promise<unknown>;
    onRequestAgain?: (id: string) => void;
}

export interface ResponderRosterHandle
{
    updateRole(id: string, partial: { holder?: ControlLockPerson | null; request?: { by: ControlLockPerson } | null }): void;
    updateResponder(id: string, partial: Partial<Omit<IncidentResponder, "id">>): void;
    setResponders(responders: IncidentResponder[]): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createIncidentHeader` throws when the container is missing, when `title` is empty, when `startedAt`, `lastUpdateAt` or `resolvedAt` is not a valid `Date`, when `updateEvery` is not a positive number of minutes, when the state, severity or priority is not one of its choices, when a choice list is empty or has a repeated value, when an action is not known, when `stickyTop` is negative, or when SlaTimer, Pill or ContextMenu is not loaded. It does not check the order of the dates, since the host's records decide them. `createResponderRoster` throws when the container is missing, when `me` or a person has no id or name, when two roles or two responders share an id, when a status is not known, when `requestedAt` is not a valid `Date`, or when ControlLock or PersonChip is not loaded.

## 4. Behaviour

**Structure.** The header is a `<header>` element named by its title. The state, severity and priority buttons are native buttons, with `aria-haspopup="menu"` and `aria-expanded`, and a name such as "State: Investigating". The roster is a `role="region"` named by `label`, with a list of roles and a list of responders.

**Safety.** No `innerHTML`. Text is set as text, and the chips, pills, menus and timers are their own components'.

**Observability.** Each component logs a change, an action and an announcement at debug level, and each update at trace level.

**Motion.** The sticky header shrinks with a short height change, and with none under `prefers-reduced-motion`.

## 5. Agent catalog (A2UI and MCP Apps)

IncidentHeader's `useWhen` is "the top of an incident's page: its title, state, severity, clocks, affected services and main actions". ResponderRoster's is "an incident's roles and the people asked to respond, with their answers". Each `avoidWhen` points to the other, and to Timeline for the incident's log.

## 6. Ribbon

No Ribbon version for either. A Ribbon holds commands and settings for a document, and an incident's header is the page's own heading, with its actions beside it.

## 7. Deliverables

- `components/incidentheader/` and `components/responderroster/`: the `.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md` of each.
- Unit tests:
  - the option checks and the missing dependencies;
  - the default and the host's choices, the tones, the menus and `editable: false`;
  - `onChange` with no change of value from a choice, and `update`;
  - the two clocks, the update due, and the stop at `resolvedAt`;
  - the services and the actions;
  - the sticky shrink, through a stand-in IntersectionObserver;
  - the roles through ControlLock, `onRoleAction` and `updateRole`;
  - the responders, their words, the relative time and Request again;
  - the announcements, and none at creation;
  - an idempotent `destroy` for each, and the surface contracts.
- One demo page for both, registered in `demo/index.html`. It shows an incident page with a made-up host, a long body to scroll under the sticky header, a narrow layout, and the dark theme.
- Playwright tests: a state change through the menu and the host, the sticky shrink on scroll, a role taken, a responder asked again, and the catalog render for both.
- Layout Studio stencils, DiagramEngine embed entries and Component Studio entries for both, and a KEYBOARD.md section for the header's menus.
- The records, as for ControlLock.

## 8. Not in scope

- The incident's log. That is Timeline, or 31.5.8 Event Timeline.
- Composing a status update. Post update calls the host, which opens its own form, or 23.7.2 Status Update Composer when it exists.
- Paging people. Request again and Add responders call the host.
