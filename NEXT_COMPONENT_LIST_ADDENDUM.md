# 31\. Proposed Additions, December 2026

**Status:** a proposal for the owner's review, 15 December 2026. Nothing here is accepted yet. When the owner accepts an entry, it moves into `MASTER_COMPONENT_LIST.md` with its own number, as §30 did.

## 31.1 Background

This section proposes new components and extensions for rich web applications. It comes from a survey of three kinds of product: design systems for control and monitoring screens, a full charting library, and incident management tools. We kept what a general web application would use: operations dashboards, incident tools, monitoring, approval flows and AI tools that act on a person's behalf. We left out what only one industry needs, such as navigation instruments, plant equipment symbols and piping diagrams.

Each entry names our nearest component, so the owner can see whether it is new or a variation on one of ours.

The priority is a proposal. **P1** is broadly useful and small to build. **P2** is useful in fewer applications, or larger. **P3** is for special settings, such as a kiosk.

## 31.2 New Components

### 31.2.1 Rich Button (P1)

**Description**: A button with a label, a one- or two-line description, and optional leading and trailing icons, laid out vertically or horizontally. It is for an action that a short label cannot explain, such as "Import from CSV: columns are matched by name".

**Key Capabilities:**

* Label on one line, and a description of up to two lines, cut with an ellipsis and complete in the accessible name.
* Leading icon, such as the action's symbol, and trailing icon, such as a chevron for "goes somewhere".
* Vertical layout, icon above text, for a tile. Horizontal layout, icon beside text, for a list.
* Full width and full height options, so a set of rich buttons can fill a grid.
* Disabled state with a reason, shown through 12.8 HelpTooltip.

**Cross-References**: 12.4 EmptyState actions, and 2.5 FormDialog and 18.2 Multi-Stage Stepper when they start with "How do you want to begin?". A group of rich buttons with one selection is 31.2.6 Choice Cards.

**References**: Windows command link, GitHub "Create new" chooser.

**Use Cases:** Empty-state actions, wizard first steps, a settings page's main actions, an app launcher's large tiles.

### 31.2.2 Split Button (P1)

**Description**: A standalone button with a primary action and a menu of related actions. Toolbar (7.1) and Ribbon (2.6) already draw split buttons inside themselves. This makes the same control usable anywhere, such as a form footer or a card.

**Key Capabilities:**

* Primary part runs the default action. Menu part opens a 12.10 ContextMenu of the others.
* Each part can be disabled on its own, for example when only the default is unavailable.
* Optional "remember the last choice", so the primary part becomes the action picked last.
* The menu can hold checkboxes, for an action with options, such as "Export, with comments".
* The keyboard opens the menu with `Alt` + `ArrowDown`, as a combobox does.

**Cross-References**: shares its menu with 12.10 ContextMenu, and its look with the split buttons of 7.1 Toolbar and 2.6 Ribbon.

**References**: Microsoft Fluent Split Button, GitHub "Merge pull request" button.

**Use Cases:** Save and Save as, Merge and Squash and merge, Export as PDF and other formats, Send and Schedule send.

### 31.2.3 Progress Button (P1)

**Description**: A button that starts a long action and shows its progress in itself, as a thin bar or as a ring around an icon. The person can see the action is running without another indicator, and the button cannot be pressed twice by mistake.

**Key Capabilities:**

* Linear type: a text button with a bar along it. Circular type: an icon button inside a progress ring, with an optional label below.
* A known percentage, or an open-ended "working" state.
* Disabled while running, with an optional Cancel.
* A finished state with a check, and a failed state with a reason, which return to normal after a set time.
* Announces start, finish and failure to a screen reader.

**Cross-References**: 2.1 and 2.2 Progress Modal for an action that must block the page. 14.1 FileUpload for uploads with a file list.

**References**: Material progress buttons.

**Use Cases:** Export, generate a report, run an agent task, sync, deploy.

### 31.2.4 Slide to Confirm (P1)

**Description**: A track with a handle that the person drags to the end to confirm an action. It is a deliberate gesture for an action that must not happen by accident, and it suits touch better than a confirm dialog.

**Key Capabilities:**

* Drag the handle past most of the track to confirm. A shorter drag springs back.
* Optional leading icon and label on the track, such as "Slide to delete 12 records".
* Disables itself after a confirm, unless the host resets it.
* **Keyboard and screen reader path:** the handle is a button. `Enter` or `Space` asks for a second press within a short time, which a live region announces. Without this, the control would need a pointer (`UI_EXPERIENCE.md` and `TOUCH_EXPERIENCE.md`).
* Follows `TOUCH_EXPERIENCE.md`: pointer capture, `pointercancel` springs back, `touch-action: pan-y` on the track.

**Cross-References**: 2.3 ConfirmDialog for the same purpose in a dialog. 31.2.5 State Switch for a setting that stays.

**References**: iOS "slide to power off".

**Use Cases:** Delete or purge, force a deploy, stop a running process, approve a payment.

### 31.2.5 State Switch (P2)

**Description**: A large two-state switch for a consequential setting, which names both the state and the action. The track says "Running", and the handle says "Stop". It can ask for a full drag, so a tap does not flip it by mistake.

**Key Capabilities:**

* State label and action label, both read by a screen reader.
* Variants for a normal state, an active state such as "Running", and a pending state while the host confirms.
* Optional drag-to-toggle with a threshold. A key press always works, with a confirm step when drag is on.
* Optional description below.

**Cross-References**: Bootstrap's form switch for an ordinary on and off. 31.2.4 Slide to Confirm for a one-time action.

**References**: industrial start and stop controls.

**Use Cases:** Maintenance mode, a kill switch for a feature flag, start or stop a pipeline, take a service out of rotation.

### 31.2.6 Choice Cards (P1)

**Description**: A set of options shown as raised cards, where the person picks one, or several when allowed. Each card can carry a title, a description, an icon and a badge. It is a radio group or checkbox group with room to explain each option.

**Key Capabilities:**

* Single choice with radio semantics and arrow-key movement, or multiple choice with checkbox semantics.
* Card content: icon, title, description, an optional badge such as "Recommended", and an optional price or value line.
* Vertical list or responsive grid.
* Required state and form participation, so it works inside 2.5 FormDialog.
* A disabled option with a reason.

**Cross-References**: 31.2.1 Rich Button for actions instead of choices. The pickers of section 1 for long lists.

**References**: Stripe plan pickers, Vercel "Choose a template".

**Use Cases:** Plan or tier choice, a wizard's "what kind of project", export format, sharing level.

### 31.2.7 Number Input (P1)

**Description**: A field for a number with a unit, local separators, limits and step buttons. MaskedEntry (3.3) formats text, and the browser's `<input type="number">` handles neither units nor separators well.

**Key Capabilities:**

* Unit shown in the field, such as "ms", "%" or "GB".
* Separators and fraction digits from the locale, with the value kept as a number.
* Minimum, maximum and step. Step buttons as plus and minus, up and down, or left and right. `ArrowUp`, `ArrowDown`, `PageUp` and `PageDown` step, with the spinbutton role.
* A read-only stepper mode, where only the buttons change the value, for a touch screen.
* Error text, helper text and label, as other form fields.

**Cross-References**: 3.6 Slider for a range the person drags. 3.3 MaskedEntry for formatted text. 30.3.2 FormDialog fields.

**References**: Fluent SpinButton, Polaris TextField with type number.

**Use Cases:** Quotas, timeouts, prices, sizes, thresholds in alert rules.

### 31.2.8 Readout and Readout List (P1)

**Description**: A compact display of a live value with its label, unit and source, and optionally its target value. A Readout List stacks readouts as rows and lines up their columns. It is denser than a MetricCard (10.2), for a panel with many values.

**Key Capabilities:**

* Value, unit, label and source, laid out vertically or horizontally.
* An optional target value, shown beside the value, and an optional suggested value from the system.
* **Data quality:** a value can be marked stale, estimated or invalid, and it then looks different and says so to a screen reader. This is the main idea worth taking.
* An alert state from the host's thresholds.
* In a list, the unit, value, target and source columns line up across rows.

**Cross-References**: 10.2 MetricCard for a headline number. 10.1 Gauge for a value on a scale. 19.4 PropertyInspector for editable properties.

**References**: monitoring panels in control room software.

**Use Cases:** Monitoring panels, IoT and device detail, service health side panels, a run's live statistics.

### 31.2.9 Alert Frame (P2)

**Description**: A border around a region of the page that shows it needs attention, with an optional flap that holds a severity icon. It marks where the problem is, where a banner only says that there is one.

**Key Capabilities:**

* Severities: alarm, warning and caution, each with its own color token and icon, and not by color alone.
* Thickness and flap variants: no flap, a small flap at a corner, or a labeled flap.
* Optional blink for an unacknowledged alarm, off under `prefers-reduced-motion`.
* The region gets an accessible description of the alert.

**Cross-References**: 7.3 BannerBar for a page-wide message. 31.3.1 for the alert list it pairs with.

**Use Cases:** A failing panel on a dashboard, a form section with a blocking problem, a map region in an incident.

### 31.2.10 Voice Recorder (P2)

**Description**: A control for recording a voice note or a spoken prompt, which shows a live waveform, the time and play and pause. It belongs beside a chat input.

**Key Capabilities:**

* Live waveform from the microphone's level, which fits its width.
* Record, pause, play back, discard and send.
* Duration counter and an optional maximum.
* The host receives the audio as a Blob. The component sends nothing itself.
* Permission and error states, such as "Microphone blocked".

**Cross-References**: 9.1 Conversation and 27.3 ChatDock, which would offer it next to the message box. 14.1 FileUpload for the attachment that results.

**References**: WhatsApp and Slack voice notes.

**Use Cases:** A spoken prompt to an AI assistant, a voice note in a comment thread, a dictated incident note.

### 31.2.11 Control Lock (P2)

**Description**: A control that shows who holds control of a shared thing, and lets a person take or release it. It can be an edit lock, or the ownership of an incident or a session.

**Key Capabilities:**

* States: free, held by me, held by someone else (with their PersonChip), and requested.
* Take, release and request, with the host deciding each one.
* A reason or location line, such as "Editing in the London office".
* Announces a change of holder.

**Cross-References**: 20.6 PersonChip, 20.8 PresenceIndicator, 23.3 Approval & Change Management. 31.5.4 Responder Roster uses it for the incident commander.

**References**: document check-out in SharePoint, incident commander in PagerDuty.

**Use Cases:** One editor at a time for a policy or a diagram, the incident commander role, a remote session's controller.

### 31.2.12 Verdict Toggle (P2)

**Description**: A three-part switch with fail, unset and pass, as icons. It records a quick judgment on an item, where a checkbox has no "not yet decided" and a select is slow.

**Key Capabilities:**

* Three states with icons and labels: fail, unset and pass. Unset is the default.
* Radio-group semantics and arrow keys.
* Optional comment request on fail.

**Cross-References**: 9.4 Human-in-the-Loop Queue, 23.3 Approval & Change Management, 31.2.6 Choice Cards for more than three options.

**Use Cases:** QA checklists, review of AI output item by item, acceptance criteria, audit checks.

### 31.2.13 On-Screen Number Pad (P3)

**Description**: A number pad on the page, for a kiosk or a touch terminal where the system keyboard is missing or covers too much. It can float or sit in the page.

**Key Capabilities:**

* Digits, a decimal separator from the locale, backspace and Enter.
* Optional arithmetic row, and an optional symbols mode.
* Attaches to a 31.2.7 Number Input, or to any field.
* Keys are 44 px or larger.

**Use Cases:** PIN entry, point of sale, shop-floor terminals, kiosks.

## 31.3 Extensions to Existing Components

### 31.3.1 NotificationCenter (17.1): alerts that need acknowledgment (P1)

Monitoring tools separate three kinds of message: **alerts** that need a person to act, **notifications** that inform, and **advice**, which is the system's suggestion with actions. Our NotificationCenter treats all messages alike. Proposed:

* A severity for alerts (alarm, warning and caution) with counts per severity on its bell button.
* **Acknowledge**, one or all, so an alert stays listed until a person has seen it, even when its cause has cleared.
* **Shelve** an alert for a set time, and **silence** its sound.
* An "advice" kind for the system's or an agent's suggestions, each with accept and dismiss actions, which ties into the AI components of section 9.

For a full operations tool, see 31.5.3 Alert Console and question 4 in §31.8.

### 31.3.2 Gauge (10.1): a trend variant (P2)

A sparkline of recent values beside a vertical scale, with the current value marked. Our Gauge has tile, ring and bar shapes, and none shows where the value has been.

### 31.3.3 19.2 Calendar / Scheduler View: compact forms (P2)

The planned calendar should include two compact forms: a **week strip** with event dots for a narrow panel, and an **agenda list** of one day's events. Both fit a side panel, where a month grid does not.

### 31.3.4 Stepper (18.2): dots, and live run states (P3)

* A **dots** form for a carousel or a short onboarding.
* **Live states** on each step (waiting, running, done, failed and skipped) with a connector between steps, for the run of an automation or a pipeline.

### 31.3.5 ThemeToggle: a display menu (P3)

One **display menu** for theme, contrast, density and text size together. A dim "dusk" theme between light and dark may follow, for a room that is dark for long hours, if the owner wants it.

### 31.3.6 WorkspaceShell (27.2) or StatusBar (7.2): a clock (P3)

A clock in the shell's header, with an optional second time zone, for operations work across zones. It needs no new component.

### 31.3.7 Toolbar (7.1): toggle buttons with two icons (P3)

A persistent toggle that swaps its icon with its state, such as microphone on and off, with `aria-pressed`. Toolbar already has toggle buttons. This adds the icon pair and a standalone form.

## 31.4 Charts

ChartPanel (10.2.1) draws four kinds today: bar, line, area and sparkline. It has no pie, no stacking, no second axis, no reference lines and no zoom. §30.3.3 already proposes band, distribution and two-series kinds. This section fills the rest of the gap for dashboards and reports.

**Already in the list:** Gauge (10.1), GraphCanvas for network graphs (10.5), TreeView for trees (6.1), Reasoning Sankey (9.9), Gantt (22.2.1), burndown, velocity and cumulative flow (22.5), and the DORA dashboard (23.6.1).

### 31.4.1 ChartPanel: more kinds that Chart.js draws (P1)

Chart.js, which ChartPanel wraps, draws these without a plugin. Each is a new `kind` with the same options, theme and screen reader table.

* **Pie and donut**, with a center label for the donut, such as the total.
* **Stacked and 100% stacked** bar and area, and **horizontal** bar.
* **Combined** bar and line, with an optional **second value axis**.
* **Scatter and bubble**, for two or three measures per item.
* **Radar**, for a profile across a few dimensions, such as a service scorecard (23.5.2).
* **Polar area**, where each sector's radius shows its value.
* **Waterfall**, drawn as floating bars, for a total and the changes that make it.

### 31.4.2 ChartPanel: reference lines, bands and event markers (P1)

* **Lines** for a threshold, a target or a service level objective, each with a label.
* **Bands** for a range, such as the normal range or an incident's time window.
* **Event markers** on a time axis, such as deploys, incidents and config changes, each with a hover card and a click event to the host.
* Each one is in the screen reader table as well.

### 31.4.3 ChartPanel: time axis, zoom and linked charts (P1)

* A real **time axis** that shows gaps in the data, instead of one label per point.
* **Zoom and pan** with the wheel, a pinch, the keyboard, or a range slider under the chart. Pinch follows `TOUCH_EXPERIENCE.md`.
* **Brush selection** of a time range, sent to the host, so a dashboard can filter its other panels by it.
* **Linked charts:** charts in one group share a crosshair and a tooltip position, so the person can compare panels at one point in time.
* **Downsampling** of long series, so a chart with many thousands of points stays fast.

### 31.4.4 ChartPanel: export and patterns (P2)

* **Export** as PNG, and the data as CSV, from the expand menu.
* **Patterns** on bars and sectors as well as colors, for people who cannot tell the colors apart.

### 31.4.5 Heatmap and Calendar Heatmap (P1)

**Description**: A grid of cells whose color shows a value, with a continuous or stepped color legend. The calendar form lays a year out as days in weeks.

**Key Capabilities:**

* Matrix form with labeled rows and columns, such as hour of day by day of week.
* Calendar form for one year, or a few months, with month labels.
* Color legend that is continuous or stepped, and that can filter the cells by range.
* A hover card per cell, and keyboard movement across cells, with the value read out.

**References**: Apache ECharts heatmap and calendar, GitHub contribution graph, PagerDuty interruption reports.

**Use Cases:** Pages by hour and weekday, error rate by service and hour, activity by day, latency by percentile and time.

### 31.4.6 Treemap and Sunburst (P2)

**Description**: Nested rectangles, or nested rings, whose area shows each part's share of a whole. The person can drill into a branch and back out through a breadcrumb.

**Key Capabilities:**

* Size by one measure, and color by a second, such as cost and its change.
* Drill down and up, with 15.3 Breadcrumb for the path.
* Labels that hide when a part is too small, with the full value in the hover card and in the screen reader table.

**References**: Apache ECharts treemap and sunburst.

**Use Cases:** Cloud cost by team and service, storage use by folder, bundle size by module, time spent by category.

### 31.4.7 Funnel (P2)

**Description**: Stages as bars that narrow, with the count and the conversion rate between each pair of stages.

**References**: Apache ECharts funnel, product analytics funnels.

**Use Cases:** Sign-up and onboarding steps, a sales pipeline, the stages of an approval flow.

### 31.4.8 Box Plot (P3)

**Description**: The spread of a measure per group, as a box from the first to the third quartile, the median, whiskers and outliers.

**References**: Apache ECharts boxplot.

**Use Cases:** Latency by endpoint, build time by repository, cycle time by team (23.6.2).

### 31.4.9 Other kinds (P3)

Proposed only if an application asks for them: **candlestick** for prices, **parallel coordinates** for many measures per item, a **stream graph** for shares over time, a **chord** diagram for flows between groups, and a **choropleth map**, which needs map data the host would supply.

## 31.5 Operations and Incident Response

The list already has much of what an incident tool needs: Event Timeline (11.1), SLA Timer (22.3.2), Triage Queue (22.3.3), Case Lifecycle Stage Tracker (22.3.1), Change Request Tracker (23.3.3), Service Catalog (23.5.1), Dependency Topology Map (23.5.4), Status Update Composer (23.7.2), Runbook Runner (23.7.3) and the DORA dashboard (23.6.1). These entries fill the gaps.

### 31.5.1 On-Call Schedule (P1)

**Description**: A timeline of who is on call. A schedule has layers, each a rotation of people with a handoff time. Later layers take precedence over earlier ones, overrides take precedence over all layers, and the result is the final schedule.

**Key Capabilities:**

* Rows for each layer, a row for overrides, and a row for the final schedule, on a shared time axis of a day, a week or a month.
* Each shift shows the person's PersonChip, and the hover card gives the start, the end and the time zone.
* **Who is on call now and next,** as a small form for a side panel or a service page.
* Create an override by dragging across a range or from a form, with the host deciding. A swap request between two people.
* Times in the viewer's time zone, with the schedule's own zone on hover.
* Gaps, where nobody is on call, are marked as an error.

**Cross-References**: 19.2 Calendar for ordinary events. 22.2.1 Gantt for the time axis. 20.6 PersonChip. 1.5 Timezone Picker.

**References**: PagerDuty schedules, Opsgenie schedules, Datadog On-Call.

**Use Cases:** Engineering on-call, support coverage, a security rotation, a facilities duty roster.

### 31.5.2 Escalation Policy Editor (P2)

**Description**: An ordered list of levels. Each level names who is notified, such as people, schedules or a team, and how long to wait before the next level. The policy can repeat a set number of times.

**Key Capabilities:**

* Add, remove and reorder levels, with the keyboard as well as by dragging.
* Targets per level through 20.7 PeoplePicker and a schedule picker.
* A wait time per level, with a minimum the host sets.
* A plain sentence preview: "If nobody acknowledges in 15 minutes, notify the team lead."
* A read-only form for a service page.

**Cross-References**: 23.3.1 Approval Flow Designer for branching flows. 22.4.5 Automation Rule Builder for conditions.

**References**: PagerDuty escalation policies, Opsgenie escalations.

**Use Cases:** Incident paging, support escalation, approval escalation after a deadline.

### 31.5.3 Alert Console (P2)

**Description**: A list of alerts and incidents for operations staff, with their state, urgency and owner, and fast actions on one or many.

**Key Capabilities:**

* States: triggered, acknowledged and resolved, or states the host names.
* Urgency and priority, with 20.1 status badges.
* **Grouping** of related alerts under one incident, with a count, and a way to split them.
* Actions: acknowledge, resolve, snooze, reassign and escalate, on one row or on a selection.
* Keyboard-first, as 22.3.3 Triage Queue is.
* New alerts arrive live without moving the row under the person's pointer or focus.

**Cross-References**: 31.3.1 for alerts in NotificationCenter. 22.3.3 Triage Queue, 5.1 DataGrid.

**References**: PagerDuty incidents list, Opsgenie alerts.

**Use Cases:** A network or security operations center, a support desk's urgent queue, alerts from an AI agent's runs.

### 31.5.4 Incident Header and Responder Roster (P1)

**Description**: The top of an incident's page. It shows the incident's title, state, severity, elapsed time and affected services, with its main actions. The roster beside it shows the incident roles and the responders.

**Key Capabilities:**

* State, severity and priority, each changeable from the header, with the host deciding.
* Elapsed time since the start, and the time since the last status update, through 22.3.2 SLA Timer.
* Affected services as 20.4 Pills.
* Actions: acknowledge, escalate, add responders, post an update (23.7.2), and resolve.
* **Roles**, such as incident commander and stakeholder liaison, each held through 31.2.11 Control Lock.
* **Responders** with their state: requested, accepted, declined or no answer, and the time since the request. Request again from the row.
* Sticks to the top as the page scrolls, and shrinks to one line.

**Cross-References**: 11.1 Event Timeline for the incident's log. 22.1.4 Record Detail Page for the rest of the page. 20.6 PersonChip and 20.8 PresenceIndicator.

**References**: PagerDuty incident roles and responders, incident.io incident pages.

**Use Cases:** Incident pages, a major support case, a security event, an outage review.

### 31.5.5 Uptime Bar (P1)

**Description**: A row of thin segments, one per day or hour, each colored by availability, with the overall percentage. It shows a service's recent history at a glance.

**Key Capabilities:**

* A day or an hour per segment, over a range the host sets, such as 90 days.
* Color by status from the 20.1 status tokens, and a pattern for each status as well.
* A hover card per segment with the availability and the incidents on that day.
* Keyboard movement across segments, with the date and value read out.
* Shrinks to fewer, wider segments on a narrow screen.

**References**: Atlassian Statuspage, PagerDuty status pages.

**Use Cases:** Status pages, service catalog rows, a vendor's history in a review.

### 31.5.6 Service Status Board (P2)

**Description**: A list of services or components in groups, each with its current state and 31.5.5 Uptime Bar, with active incidents and planned maintenance above. It works as an internal board or as a public status page.

**Key Capabilities:**

* Groups that expand and collapse, with the worst state shown on the group.
* Active incidents with their latest update, and planned maintenance with its window.
* A subscribe action that the host handles.
* A compact form for a dashboard tile.

**Cross-References**: 23.5.1 Service Catalog Browser, 20.1 Status Badges, 31.5.7 Maintenance Window.

**References**: Atlassian Statuspage, PagerDuty status pages, cloud provider health dashboards.

**Use Cases:** A public status page, an internal health board, a customer's view of their tenant's services.

### 31.5.7 Maintenance Window (P3)

**Description**: A form and a list for planned periods when alerts are held for some services, with the start, the end, the services and a reason.

**Cross-References**: 19.2 Calendar to show the windows. 23.3.3 Change Request Tracker for the change behind a window.

**References**: PagerDuty maintenance windows.

**Use Cases:** Planned upgrades, a database migration, a vendor's announced downtime.

### 31.5.8 Event Timeline (11.1): an incident log (P2)

* **Pin** an entry as a key moment, so the review shows only the pinned entries.
* Filter by kind, such as alerts, actions, status updates and chat.
* Add a note at a point in time after the fact, marked as added later.

## 31.6 Already Covered

| Idea | Our component |
| :---- | :---- |
| Tooltips and pinned hover detail | 12.8 HelpTooltip, 12.9 HoverCard with tap to pin |
| Toasts with actions | Toast |
| Top bar, app menu, user menu | WorkspaceShell, AppLauncher, NavRail, Sidebar, UserMenu |
| Breadcrumb, pagination, tree navigation | Breadcrumb, DataGrid's pagination, TreeView |
| Tabs and accordions | TabbedPanel, ReasoningAccordion, Bootstrap's accordion |
| Badges, status dots, tags and chips | StatusBadge, Pill, Tagger, FacetSearch |
| Range slider with two thumbs | Slider |
| Segmented and grouped toggle buttons | Toolbar's segmented groups, Bootstrap's button groups |
| Menus and drop-down buttons | ContextMenu, Bootstrap dropdowns |
| Modal forms | FormDialog |
| Gauges, horizontal, vertical and radial | Gauge |
| Tables | DataGrid |
| Network graphs and trees as charts | GraphCanvas, SpineMap, TreeView |
| MTTA and MTTR over time | MetricCard and ChartPanel, in 23.6.1 DORA dashboard |
| Runbooks and status updates | 23.7.3 Runbook Runner, 23.7.2 Status Update Composer |

## 31.7 Summary Matrix Rows to Add

| \# | Component | Category | Priority | Status |
| :---- | :---- | :---- | :---- | :---- |
| 31.2.1 | Rich Button | Buttons | P1 | PROPOSED |
| 31.2.2 | Split Button | Buttons | P1 | PROPOSED |
| 31.2.3 | Progress Button | Buttons | P1 | PROPOSED |
| 31.2.4 | Slide to Confirm | Buttons | P1 | PROPOSED |
| 31.2.5 | State Switch | Data Entry | P2 | PROPOSED |
| 31.2.6 | Choice Cards | Data Entry | P1 | PROPOSED |
| 31.2.7 | Number Input | Data Entry | P1 | PROPOSED |
| 31.2.8 | Readout and Readout List | Metrics | P1 | PROPOSED |
| 31.2.9 | Alert Frame | System Feedback | P2 | PROPOSED |
| 31.2.10 | Voice Recorder | AI and Communication | P2 | PROPOSED |
| 31.2.11 | Control Lock | Collaboration | P2 | PROPOSED |
| 31.2.12 | Verdict Toggle | Data Entry | P2 | PROPOSED |
| 31.2.13 | On-Screen Number Pad | Data Entry | P3 | PROPOSED |
| 31.3.1 | NotificationCenter alerts | System Feedback | P1 | PROPOSED (extension) |
| 31.3.2 | Gauge trend | Metrics | P2 | PROPOSED (extension) |
| 31.3.3 | Calendar compact forms | Layout | P2 | PROPOSED (extension) |
| 31.3.4 | Stepper dots and run states | Workflows | P3 | PROPOSED (extension) |
| 31.3.5 | ThemeToggle display menu | Theme | P3 | PROPOSED (extension) |
| 31.3.6 | Shell clock | Navigation | P3 | PROPOSED (extension) |
| 31.3.7 | Toolbar icon-pair toggles | Toolbars | P3 | PROPOSED (extension) |
| 31.4.1 | ChartPanel kinds | Metrics | P1 | PROPOSED (extension) |
| 31.4.2 | ChartPanel lines, bands and markers | Metrics | P1 | PROPOSED (extension) |
| 31.4.3 | ChartPanel time axis, zoom and linking | Metrics | P1 | PROPOSED (extension) |
| 31.4.4 | ChartPanel export and patterns | Metrics | P2 | PROPOSED (extension) |
| 31.4.5 | Heatmap and Calendar Heatmap | Metrics | P1 | PROPOSED |
| 31.4.6 | Treemap and Sunburst | Metrics | P2 | PROPOSED |
| 31.4.7 | Funnel | Metrics | P2 | PROPOSED |
| 31.4.8 | Box Plot | Metrics | P3 | PROPOSED |
| 31.4.9 | Other chart kinds | Metrics | P3 | PROPOSED |
| 31.5.1 | On-Call Schedule | Operations | P1 | PROPOSED |
| 31.5.2 | Escalation Policy Editor | Operations | P2 | PROPOSED |
| 31.5.3 | Alert Console | Operations | P2 | PROPOSED |
| 31.5.4 | Incident Header and Responder Roster | Operations | P1 | PROPOSED |
| 31.5.5 | Uptime Bar | Operations | P1 | PROPOSED |
| 31.5.6 | Service Status Board | Operations | P2 | PROPOSED |
| 31.5.7 | Maintenance Window | Operations | P3 | PROPOSED |
| 31.5.8 | Event Timeline incident log | Operations | P2 | PROPOSED (extension) |

## 31.8 Questions for the Owner

1. **Which entries to accept**, and does the priority look right?
2. **Rich Button and Choice Cards** could be one component with an action mode and a choice mode. One is simpler to learn, two are simpler to use. Which do you prefer?
3. **Slide to Confirm and State Switch** both use a deliberate drag. Should the drag also be an option on ConfirmDialog, instead of a separate component?
4. **Alerts:** should NotificationCenter get only the light form in 31.3.1, with 31.5.3 Alert Console as the full form for operations tools? Or should one of the two be enough?
5. **A dusk theme (31.3.5):** do you want a third theme between light and dark, or only the display menu?
6. **How to draw the new charts.** Chart.js draws 31.4.1 to 31.4.4, with its zoom and annotation plugins for 31.4.2 and 31.4.3. The kinds in 31.4.5 to 31.4.9 need more. The choices are Chart.js plugins for each kind, our own SVG, or a second chart library for those kinds only. Any of them is served from `/lib/` and pinned, as our other dependencies are. Which do you prefer?
7. **Operations components** (31.5): should they live in this library, as the rest of section 23 does, or in a separate operations package that builds on it?
