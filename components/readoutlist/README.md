<!-- AGENT: Documentation for the ReadoutList component: usage, API and accessibility. Spec: specs/readout.prd.md. -->

# ReadoutList

Live values stacked as rows, such as a device's sensors or a service's health. Each row is a horizontal [Readout](../readout/README.md), so it shows the same quality and alert words. The label, value, unit, target, source and status columns line up across rows.

## Quick Start

Each row is a Readout, so load it first.

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/readout/readout.css">
<link rel="stylesheet" href="components/readoutlist/readoutlist.css">

<div id="sensors"></div>
<script src="components/readout/readout.js"></script>
<script src="components/readoutlist/readoutlist.js"></script>
<script>
    const sensors = createReadoutList("sensors", {
        label: "Sensors",
        decimals: 1,
        items: [
            { id: "temp", label: "Temperature", value: 21.4, unit: "°C", target: 22, source: "Sensor 1" },
            { id: "co2", label: "CO2", value: 612, unit: "ppm", quality: "estimated" },
        ],
    });

    sensors.update("temp", { value: 26.5, alert: "critical" });
</script>
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The list's name for a screen reader, such as "Sensors". |
| `items` | `ReadoutListItem[]` | required | The rows: `{ id, label }` and any part of a Readout's reading. |
| `decimals` | `number` | up to 2 | Decimals for a number, in every row. |
| `locale` | `string` | the browser's | The locale for numbers, in every row. |
| `labels` | `object` | English | The words, in every row, as Readout takes them. |
| `cssClass` | `string` | none | More classes for the root element. |

`createReadoutList` throws when the container is missing, when `label` is empty, when two items share an id, or when Readout is not loaded.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `update(id, partial)` | `void` | Changes any part of one row's reading. Throws on an unknown id. |
| `setItems(items)` | `void` | Replaces the rows. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the list and its rows. A second call does nothing. |

## Agent catalog

It is `ReadoutList` in the A2UI and MCP Apps catalog, at `display` conformance. Readout is a declared dependency, so the adapter loads it. `cssClass` is host-only.

## Accessibility

- The list is a `role="list"` named by its label, and each row is a `role="listitem"` that holds a Readout group.
- One polite live region announces a row's change into an alert, as "Temperature: Critical". The rows have none of their own, so a screen reader hears each alert once.
- The columns line up through CSS subgrid. A column that no row uses takes no space.

## Ribbon

No Ribbon version. A Ribbon holds commands and settings, not live values.
