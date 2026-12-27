<!--
  ⚓ CONCEPT: KeyboardShortcutRegistry
  📜 PURPOSE: Defines the canonical set of keyboard combinations for the Enterprise SaaS platform to ensure consistency across all sub-apps (Diagramming, ToDo, Project Mgmt, etc.).
  🔗 RELATES: [[UX_UI_GUIDELINES]], [[AccessibilityFocus]], [[MASTER_COMPONENT_LIST]]
  ⚡ FLOW: [User Input] -> [Component Event Listener] -> [Keyboard Registry Mapping]
-->

# Keyboard Shortcut Registry

This document defines the mandatory keyboard shortcuts for all components and applications within the Enterprise SaaS ecosystem. Consistency is the primary goal: a key combination must perform the identical action regardless of the specific tool in focus.

## 1. Global Standard Shortcuts (OS Parity)

These shortcuts must always follow standard OS conventions.

| Shortcut | Action | Scope |
| :--- | :--- | :--- |
| `Ctrl + C` | **Copy** selected item(s) or text | Global |
| `Ctrl + V` | **Paste** from clipboard | Global |
| `Ctrl + X` | **Cut** selected item(s) | Global |
| `Ctrl + Z` | **Undo** last action | Global |
| `Ctrl + Y` | **Redo** last undone action | Global |
| `Ctrl + S` | **Save** current state / work item | Global |
| `Ctrl + F` | **Find** / Search within current view | Global |
| `Ctrl + P` | **Print** / Export to PDF | Global |
| `Ctrl + A` | **Select All** in current context | Global |
| `Delete` | **Delete** selected item(s) | Global |
| `Esc` | **Cancel** current action / Close dialog | Global |

## 2. Application Shell & Navigation

Shortcuts for interacting with the `DockLayout`, `Sidebar`, and `TabbedPanel`.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Ctrl + K` | **Command Palette** (Search actions/entities) | [[CommandPalette]] |
| `Ctrl + ` | **Toggle Left Sidebar** (Expand/Collapse) | [[Sidebar]] |
| `Ctrl + J` | **Toggle Bottom Panel** (Log/Terminal) | [[TabbedPanel]] |
| `Ctrl + B` | **Toggle Right Sidebar** (Properties) | [[Sidebar]] |
| `Ctrl + 1-9` | **Switch Tab** by index (1 to 9) | [[TabbedPanel]] |
| `Ctrl + Tab` | **Next Tab** | [[TabbedPanel]] |
| `Ctrl + Shift + Tab` | **Previous Tab** | [[TabbedPanel]] |
| `Alt + D` | **Focus Address Bar** / Breadcrumb | [[Breadcrumb]] |
| `F1` | **Help** / Documentation for current view | Global |

### Site Header

[[SiteHeader]]. The skip link is the first focusable element. Below 992 px the menu button is a disclosure: the focus is not trapped in the open menu.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Enter` / `Space` on the menu button | **Open or Close** the menu | [[SiteHeader]] |
| `Escape` | **Close** the open menu, and return the focus to the menu button | [[SiteHeader]] |

### Consent Banner

[[ConsentBanner]]. A region, not a dialog: the focus is not trapped, and the banner does not take the focus when it shows. After a choice the focus returns to the element that opened the settings, or to `<main>`.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Escape` in the settings | **Return** to the first layer, with the focus on "Choose" | [[ConsentBanner]] |
| `Space` on a category switch | **Turn** the category on or off | [[ConsentBanner]] |

### Doc Viewer, adopt mode

[[DocViewer]]. On a static page DocViewer adopted, the contents are a `nav` of links, and a branch is a `<details>`, so `Tab` reaches each link and each branch title.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowRight` on a branch title | **Open** the branch | [[DocViewer]] |
| `ArrowLeft` | **Close** the branch, from its title or a link inside it, and move the focus to the title | [[DocViewer]] |
| `Enter` / `Space` on a branch title | **Open or Close** the branch, natively | [[DocViewer]] |
| `Escape` in the open contents, below 768 px | **Close** the contents, and return the focus to the toggle | [[DocViewer]] |

## 3. Data Views (Grids, Trees & Lists)

Standardized navigation for `TreeGrid`, `TreeView`, and `DataGrid`.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Arrow Keys` | **Move Selection** (Up/Down/Left/Right) | [[TreeGrid]], [[TreeView]] |
| `Enter` | **Edit Cell** or Open Item | [[TreeGrid]], [[TreeView]] |
| `Space` | **Toggle Selection** (Checkbox) | [[TreeView]], [[TreeGrid]] |
| `F2` | **Rename** selected item | [[TreeView]], [[TreeGrid]] |
| `Right Arrow` | **Expand** current node | [[TreeView]], [[TreeGrid]] |
| `Left Arrow` | **Collapse** current node | [[TreeView]], [[TreeGrid]] |
| `Home` | **Move to First** item/cell | [[TreeGrid]], [[DataGrid]] |
| `End` | **Move to Last** item/cell | [[TreeGrid]], [[DataGrid]] |
| `PageUp / Down` | **Scroll Page** | [[DataGrid]] |

## 4. Rich Content & Editors

Shortcuts for `MarkdownEditor`, `CodeEditor`, and `SmartTextInputEngine`.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Ctrl + B` | **Bold** selected text | [[MarkdownEditor]] |
| `Ctrl + I` | **Italic** selected text | [[MarkdownEditor]] |
| `Ctrl + K` | **Insert Link** (when text selected) | [[MarkdownEditor]] |
| `@` | **Trigger Mention** | [[SmartTextInputEngine]] |
| `#` | **Trigger Resource Link** | [[SmartTextInputEngine]] |
| `$` | **Trigger Formula** | [[SmartTextInputEngine]] |
| `/` | **Trigger Slash Command** | [[SmartTextInputEngine]] |
| `Shift + Enter` | **Soft Break** (New line without submit) | [[Conversation]] |

### Query Expression Builder

[[ExpressionBuilder]] (#207, #237). The keys with a name act on the checked rows, or on the row that holds the focus when none is checked. Every action is also a button.

| Shortcut | Action | Name |
| :--- | :--- | :--- |
| `↑` / `↓` | On a check box, **Go** to the check box of the line above or below | |
| `Space` | **Check** or uncheck the focused row | |
| `Shift + ↑` / `Shift + ↓` | On a check box, **Check** the row above or below in the same level too | |
| `Alt + G` | **Group** the checked rows | `group` |
| `Alt + Shift + G` | **Ungroup** the checked group | `ungroup` |
| `Alt + ↑` | **Move Up** one place, into a group above or out at a group's top | `moveUp` |
| `Alt + ↓` | **Move Down** one place, into a group below or out at a group's bottom | `moveDown` |

### Number Input

[[NumberInput]] has the spinbutton role. The wheel does not change the value.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowUp` / `ArrowDown` | **Step** up or down by one step | [[NumberInput]] |
| `PageUp` / `PageDown` | **Large Step**, 10 steps by default, as in Slider | [[NumberInput]] |
| `Home` / `End` | **Go to the Limit**, when the minimum or maximum is set | [[NumberInput]] |
| `Enter` | **Commit** the typed text. The key goes on to a form. | [[NumberInput]] |
| `Escape` | **Put Back** the value when the text has changed. Otherwise the key goes on to a dialog. | [[NumberInput]] |

### Split Button

[[SplitButton]]. The menu is a [[ContextMenu]], so its own keys apply inside it.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Enter` / `Space` / `ArrowDown` | **Open Menu** on the arrow part | [[SplitButton]] |
| `Alt + ArrowDown` | **Open Menu** from the main part, as on a combobox | [[SplitButton]] |

### Uptime Bar

[[UptimeBar]]. The bar is one tab stop.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowLeft` / `ArrowRight` | **Move** to the segment before or after, with its hover card | [[UptimeBar]] |
| `Home` / `End` | **Move** to the first or the last segment | [[UptimeBar]] |
| `Enter` / `Space` | **Pick** the segment | [[UptimeBar]] |

### Incident Header

[[IncidentHeader]]. The state, severity and priority are menu buttons.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Enter` / `Space` on a field | **Open** its menu, with the current value marked | [[IncidentHeader]] |
| `ArrowUp` / `ArrowDown` in the menu | **Move** between the choices | [[IncidentHeader]] |
| `Enter` in the menu | **Ask** the host for that choice | [[IncidentHeader]] |
| `Escape` in the menu | **Close** it, and the focus goes back to the field | [[IncidentHeader]] |

### Confirm Dialog slide to confirm

[[ConfirmDialog]] with `slide`. A pointer drags the handle to the end; these keys are the path without a pointer.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Enter` / `Space` on the handle | **Arm**, then **Confirm** with a second press within 3 seconds | [[ConfirmDialog]] |

### Choice Cards

[[ChoiceCards]]. Each card holds the browser's own radio or checkbox, so these are the native keys.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowDown` / `ArrowRight` | **Choose Next** card of one choice, skipping a disabled one | [[ChoiceCards]] |
| `ArrowUp` / `ArrowLeft` | **Choose Previous** card of one choice | [[ChoiceCards]] |
| `Space` | **Check** or uncheck a card of several | [[ChoiceCards]] |

## 5. AI & Agent Interactions

Specific to `Conversation` and agentic monitoring tools.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Ctrl + Enter` | **Submit Message** to Agent | [[Conversation]] |
| `Ctrl + Up` | **Navigate History** (Previous message) | [[Conversation]] |
| `Ctrl + .` | **Stop Generation** / Cancel Agent | [[Conversation]] |
| `Ctrl + Shift + C` | **Copy Code Block** (Last response) | [[Conversation]] |

## 6. Planning & Strategy

Specific to `Timeline`, `Gantt`, and `Kanban`.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `+` | **Zoom In** | [[Timeline]], [[Gantt]] |
| `-` | **Zoom Out** | [[Timeline]], [[Gantt]] |
| `0` | **Reset Zoom** to 100% | [[Timeline]], [[Gantt]] |
| `N` | **Create New Item** (Task/Event) | [[Kanban]], [[Backlog]] |
| `T` | **Scroll to "Today"** | [[Timeline]], [[Gantt]] |

### Gantt

[[Gantt]]. The chart is one tab stop, with a roving focus over the row labels and the bars. The zoom and Today keys are in the table above.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowUp` / `ArrowDown` | **Move** to the row above or below, to the bar nearest in time | [[Gantt]] |
| `ArrowLeft` / `ArrowRight` | **Move** between the bars of a row, and between a label and its first bar | [[Gantt]] |
| `ArrowRight` / `ArrowLeft` on a group label | **Expand** or **collapse** the group. On a child row, `ArrowLeft` goes to its group | [[Gantt]] |
| `Home` / `End` | **Move** to the first or the last bar of the row | [[Gantt]] |
| `Space` | **Select** the bar | [[Gantt]] |
| `Enter` | **Open** the bar, or expand or collapse a group | [[Gantt]] |
| `Alt + ArrowLeft` / `Alt + ArrowRight` | **Ask** to move the bar by one snap, in edit mode | [[Gantt]] |
| `Alt + Shift + ArrowLeft` / `Alt + Shift + ArrowRight` | **Ask** to move the bar's end by one snap, in edit mode | [[Gantt]] |
| `L`, then `Enter` on another bar | **Ask** for a link from the first bar to the second, in edit mode. `Escape` stops | [[Gantt]] |

### OnCallSchedule

[[OnCallSchedule]]. The chart is a [[Gantt]] that fills its width, so the keys to move between the rows and the bars are Gantt's, above. No shift moves and nothing links, so `Alt` with the arrows and `L` do nothing, and the zoom keys are off. The toolbar is native buttons. Add override is the keyboard's way to ask for an override, in place of a drag.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Space` | **Select** the bar, for Add override and Request swap | [[OnCallSchedule]] |
| `Enter` | **Open** the bar, so the host can show it or change an override | [[OnCallSchedule]] |

### Notification Center

[[NotificationCenter]]. The arrow keys move between the rows. `Tab` reaches the buttons in a row, and a key on a button belongs to that button (#345).

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `Enter` / `Space` on a row | **Open** the notification, the alert or the advice | [[NotificationCenter]] |
| `ArrowUp` / `ArrowDown` | **Move** to the row before or after | [[NotificationCenter]] |
| `Delete` on a row | **Dismiss** a notification or advice. An alert is not dismissed, since the host removes it | [[NotificationCenter]] |
| `Escape` | **Close** the panel, and the focus goes back to the bell | [[NotificationCenter]] |

### Heatmap

[[Heatmap]]. The chart is one tab stop over its canvas. Each move draws a ring round the cell, opens its hover card and reads the cell out. The legend's bands are native buttons.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` | **Move** to the next cell. A move off the grid, or to a day outside the calendar's span, stays put | [[Heatmap]] |
| `Home` / `End` | **Move** to the first or the last cell of the row | [[Heatmap]] |
| `Ctrl + Home` / `Ctrl + End` | **Move** to the first or the last cell of the grid | [[Heatmap]] |
| `Enter` / `Space` | **Select** the cell | [[Heatmap]] |

### ChartPanel

[[ChartPanel]]. A chart with `onSelect`, `onMarker`, `selectable` or `zoomable` is one tab stop over its canvas. Each move highlights the bar, point or slice as a hover does, with its tooltip, and reads it out. The markers are a row after the last series. On a marker, its card shows and it is read out. A chart that takes no choice and does not zoom is not in the tab order. The expand button and the zoom buttons are native buttons. On a chart with a `linkGroup`, the other charts of the group show the time of the item or marker the keys are on, with a crosshair and their nearest points.

| Shortcut | Action | Component |
| :--- | :--- | :--- |
| `ArrowLeft` / `ArrowRight` | **Move** to the item before or after in the series. A move past either end stays put. On a downsampled time axis, the items are the drawn points | [[ChartPanel]] |
| `ArrowUp` / `ArrowDown` | **Move** to the series before or after, at the same place. `ArrowDown` past the last series moves to the markers, at the first one at or after that place. `ArrowUp` from the markers moves back to the last series | [[ChartPanel]] |
| `ArrowLeft` / `ArrowRight` (on the markers) | **Move** to the marker before or after | [[ChartPanel]] |
| `Home` / `End` | **Move** to the first or the last item of the series, or the first or the last marker | [[ChartPanel]] |
| `Enter` / `Space` | **Choose** the item: `onSelect`, then the `select` event. On a marker: `onMarker`, then the `marker` event | [[ChartPanel]] |
| `+` / `-` | **Zoom** a zoomable chart in or out, around the middle of its span. When an arrow key moves past the edge of a zoomed chart, the chart pans just enough to show the next item | [[ChartPanel]] |
| `0` | **Show all times** on a zoomable chart | [[ChartPanel]] |
| `Escape` | **Close** an expanded chart, wherever the focus is | [[ChartPanel]] |

---

## Overriding Key Bindings

Every interactive component accepts an optional `keyBindings` property in its options
object. Pass a partial map of **action name** to **combo string** to override the
defaults listed above.

### Combo String Format

`"Modifier+Modifier+Key"` — modifiers are `Ctrl`, `Shift`, `Alt`; the final segment
is the `KeyboardEvent.key` value (e.g., `"ArrowRight"`, `"Enter"`, `" "` for Space,
`"a"`, `"F2"`).

### Example — Override Conversation Submit Key

```typescript
const chat = new Conversation({
    // Revert to Enter (instead of the default Ctrl+Enter):
    keyBindings: {
        "submit": "Enter",
        "softBreak": "Shift+Enter",
    },
});
```

### Example — Remap TabbedPanel Tab Switching

```typescript
const panel = new TabbedPanel({
    keyBindings: {
        "nextTab": "Alt+ArrowRight",
        "prevTab": "Alt+ArrowLeft",
    },
});
```

### Available Action Names

Each component documents its action names in `DEFAULT_KEY_BINDINGS` near the top
of its TypeScript source file. Common action names across components:

| Action Name | Typical Default | Components |
| :--- | :--- | :--- |
| `moveUp` / `moveDown` | `ArrowUp` / `ArrowDown` | TreeView, TreeGrid, DataGrid, FileExplorer |
| `expand` / `collapse` | `ArrowRight` / `ArrowLeft` | TreeView, TreeGrid |
| `submit` | `Ctrl+Enter` | Conversation |
| `escape` | `Escape` | Most components |
| `nextTab` / `prevTab` | `Ctrl+Tab` / `Ctrl+Shift+Tab` | TabbedPanel |
| `zoomIn` / `zoomOut` | `+` / `-` | Timeline |

---

## Implementation Guidelines

1. **Prevent Default:** Always use `event.preventDefault()` for registered global shortcuts to avoid browser collisions (e.g., `Ctrl+S` trying to save the HTML page).
2. **Contextual Hijacking:** A shortcut should only be "hijacked" if the component has focus. For example, `Arrow Keys` move the selection in a Grid, but scroll the page if no focus is set.
3. **KeyTip System:** When the `Alt` key is pressed, components should optionally display [[KeyTips]] (small badges) over toolbar items to guide keyboard-only discovery.
4. **WCAG Compliance:** Ensure all shortcuts have high-contrast visual focus states [[AccessibilityFocus]].
