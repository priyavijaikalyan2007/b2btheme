<!-- AGENT: Documentation for the TimezonePicker component. -->

# TimezonePicker

A searchable dropdown selector for IANA timezones with grouped regions, UTC offset display, and live current-time preview.

## Quick Start

```html
<link rel="stylesheet" href="components/timezonepicker/timezonepicker.css">
<script src="components/timezonepicker/timezonepicker.js"></script>

<div id="my-tz"></div>
<script>
    var picker = createTimezonePicker("my-tz", {
        timezone: "America/New_York",
        onSelect: function(tz) { console.log("Selected:", tz); }
    });
</script>
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `timezone` | `string` | `"UTC"` | Initial IANA timezone or "local" |
| `showTimePreview` | `boolean` | `true` | Live clock in dropdown footer |
| `showFormatHint` | `boolean` | `true` | IANA identifier below input |
| `showFormatHelp` | `boolean` | `true` | Help icon and tooltip |
| `formatHelpText` | `string` | — | Custom help tooltip text |
| `disabled` | `boolean` | `false` | Disable the component |
| `readonly` | `boolean` | `false` | Read-only mode |
| `size` | `"mini" \| "sm" \| "default" \| "lg"` | `"default"` | Size variant |
| `compact` | `boolean` | `false` | One button with the zone's city and offset, which opens the same dropdown. It fits beside a search bar. No format hint or help icon. See below |
| `placeholder` | `string` | `"Select a timezone..."` | Input placeholder |
| `onSelect` | `(tz: string) => void` | — | Selection callback |
| `onChange` | `(tz: string) => void` | — | Change callback |
| `onOpen` | `() => void` | — | Dropdown open callback |
| `onClose` | `() => void` | — | Dropdown close callback |

## Public API

| Method | Returns | Description |
|--------|---------|-------------|
| `getValue()` | `string` | Current IANA timezone |
| `setValue(tz)` | `void` | Set timezone programmatically |
| `getOffset()` | `string` | Current UTC offset (e.g., "GMT-5") |
| `open()` | `void` | Open dropdown |
| `close()` | `void` | Close dropdown |
| `enable()` | `void` | Enable component |
| `disable()` | `void` | Disable component |
| `destroy()` | `void` | Remove from DOM |

## Features

- **Searchable dropdown** with substring matching on timezone name and offset. A city's name matches with a space or a hyphen, so `los angeles` finds America/Los_Angeles. A zone the browser lists by an old IANA name matches by its current name too, so `kolkata` finds Asia/Calcutta (#213). The list and the values keep the browser's names.
- **Grouped by region** — Common timezones first, then Americas, Europe, Asia, Pacific, etc.
- **Live time preview** — Shows current time in the selected timezone, updated every second
- **UTC offset display** — Each timezone shows its current GMT offset
- **Keyboard navigation** — Arrow keys, Enter to select, Escape to close
- **Accessible** — WAI-ARIA combobox/listbox pattern

## Compact form

`compact: true` shows one button instead of the field, such as **🌐 Kolkata GMT+5:30**. It opens the same dropdown, with the search and the list. A click, `Enter`, `Space` and `ArrowDown` open it, and `Escape` closes it. Its accessible name says the whole zone, such as "Time zone: Asia/Kolkata, GMT+5:30". A zone the browser lists by an old name shows its current city, so Asia/Calcutta shows Kolkata, and `getValue()` still returns Asia/Calcutta.

It fits **beside** a search bar, for the zone a page sends with each search (#208):

```html
<div class="d-flex flex-wrap align-items-start gap-2">
    <div id="search" class="flex-grow-1"></div>
    <div id="zone"></div>
</div>
<script>
    var zone = createTimezonePicker("zone", { compact: true, timezone: "local" });
    // Send zone.getValue() with each search.
</script>
```

Beside the bar, not inside it: the bar's input, chips and clear button keep their own focus order, and on a narrow screen the button wraps below the bar.

## Zone search for other components

The picker publishes its search as `window.searchTimezones(query)`, so another component finds a zone the same way. FacetSearch uses it to suggest zones in its query syntax (#206).

```javascript
searchTimezones("kol");
// [{ zone: "Asia/Kolkata", offset: "GMT+5:30" }, { zone: "Asia/Srednekolymsk", offset: "GMT+11" }]
```

It returns the matching zones, each by its current IANA name, with its UTC offset now. The zones whose city starts with the query come first.

## Pointer and touch

- **Choosing.** A zone is chosen on the click, on the up event. A press keeps focus in the input, so a finger that scrolls the list chooses nothing (`TOUCH_EXPERIENCE.md` section 9, item 2, and section 6.6).
- **Targets.** Under a coarse pointer the toggle and the help button are 44 px, and the fields, the compact button and each zone 44 px high (section 7). Hover colors show only on a device with hover.
- **Scrolling.** The list keeps its scroll at the end.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `ArrowDown` | Open dropdown or move highlight down |
| `ArrowUp` | Move highlight up |
| `Enter` | Select highlighted timezone |
| `Escape` | Close dropdown |

## Dependencies

- Bootstrap CSS (input-group, form-control, btn)
- Bootstrap Icons CSS
- Does **not** require Bootstrap JS
