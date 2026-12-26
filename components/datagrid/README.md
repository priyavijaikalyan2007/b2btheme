# DataGrid

High-performance flat data table with sorting, filtering, pagination, column resize, row selection, inline editing, virtual scrolling, footer aggregation, and CSV export.

## Quick Start

```html
<link rel="stylesheet" href="components/datagrid/datagrid.css">
<script src="components/datagrid/datagrid.js"></script>
<script>
    var grid = createDataGrid({
        columns: [
            { id: "name", label: "Name", sortable: true, filterable: true },
            { id: "status", label: "Status", filterType: "select",
              filterOptions: [
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" }
              ]},
            { id: "amount", label: "Amount", align: "right", aggregate: "sum" }
        ],
        rows: [
            { id: "1", data: { name: "Acme Corp", status: "active", amount: 1234.56 } },
            { id: "2", data: { name: "Beta Inc", status: "inactive", amount: 567.89 } }
        ],
        showFooter: true,
        selectable: "checkbox"
    }, "my-container");
</script>
```

## A static page's table

A static page can send a read-only table in its markup, so it shows with scripts blocked, in a reader view and to a search engine. The stylesheet styles it as a read-only DataGrid, and the script, with `adopt: true`, makes it a grid.

This is the one DataGrid markup the factory does not render: render mode draws its grid with `div`s, and a page writes a `table`. The stylesheet styles both.

### A table

```html
<div class="datagrid datagrid-striped">
  <div class="datagrid-scroll-container" role="region" aria-labelledby="subprocessors-caption" tabindex="0" data-dui-region="datagrid:scroll-container">
    <table class="datagrid-table">
      <caption id="subprocessors-caption">Subprocessors</caption>
      <thead>
        <tr><th scope="col">Name</th><th scope="col">Purpose</th><th scope="col">Location</th></tr>
      </thead>
      <tbody>
        <tr><td>Example Hosting</td><td>Hosting</td><td>United States</td></tr>
        <tr><td>Sample Mail</td><td>Email</td><td>Ireland</td></tr>
      </tbody>
    </table>
  </div>
</div>
```

- **A plain table,** with a `caption`, column headers in `thead` with `scope="col"`, and the rows in one `tbody`. A row can start with a `th scope="row"`.
- **The scroll container** is a named region the keyboard can reach: `role="region"`, `aria-labelledby` on the caption, and `tabindex="0"`. On a narrow screen the table scrolls sideways inside it, and the page never does. `data-dui-region` names it, as in render mode.
- **`datagrid-striped`** shades alternate rows, and **`datagrid-dense`** makes the rows compact, as in render mode. The header row stays at the top.
- **With no script** the table reads as a table, and nothing on it moves.

### Adopting the table

```javascript
var grid = createDataGrid({ adopt: true, onSort: function(sorts) { console.log(sorts); } }, "subprocessors");
```

`adopt: true` takes the table in the container, in place of rendering a grid. It moves rows and cells, and replaces none:

- **The grid.** The table takes `role="grid"` and `aria-readonly="true"`, so a screen reader then treats it as a widget. The grid is one tab stop in place of the scroll region's.
- **The keys** are DataGrid's: the arrows move between cells, Home and End to the ends of a row, Ctrl+Home and Ctrl+End to the first and last cells, and Ctrl+Shift+Left and Right move the focused column. The header row is part of the grid: Enter or Space on a header sorts by it, and Shift adds it to the sort.
- **Sorting.** A click on a header sorts by it, ascending, then descending, then not at all, and Shift adds it to the sort. Each header carries `aria-sort`, and each sort is announced. A cell sorts by its `data-sort-value` when the page gives one, else by its text, as a number when both are numbers. Sorting moves the rows.
- **Resizing.** Each header has a resize handle. A width is set through the CSSOM, which a strict Content-Security-Policy allows.
- **Not in adopt mode:** editing, selection, paging, filters, the footer, CSV export, showing and hiding columns, and dragging headers to reorder them. The table is read-only, and the page sends every row.
- **`destroy()`** puts the rows, the cells and every attribute back as the page sent them.
- **Adopting needs** the `containerId`, and a `table.datagrid-table` with a `thead` row and a `tbody` in that container. The factory throws without them.

| Method | In adopt mode |
|---|---|
| `sort()`, `clearSort()`, `getState()`, `setState()` | Work. The state is `{ sort }`. |
| `getColumns()` | The headers, each `{ id, label }`. A header's id is its `data-col-id`, or its text. |
| `setColumnWidth()` | Works. |
| `on()` | `"sort"` sends the sort, as in render mode. |
| `getElement()` | The `.datagrid`. |
| `getPage()`, `getPageCount()`, `getSelectedRows()` | 1, 1 and none. |
| The rest | Throw: an adopted table shows the rows the page sent. |

## API

### `DataGridOptions`

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `columns` | `DataGridColumn[]` | *required* unless adopting | Column definitions |
| `rows` | `DataGridRow[]` | `[]` | Initial row data |
| `pageSize` | `number` | `50` | Rows per page (0 = no pagination) |
| `pageSizeOptions` | `number[]` | `[25, 50, 100, 250]` | Page size dropdown options |
| `serverSide` | `boolean` | `false` | Server-side pagination mode |
| `virtualScrolling` | `"auto" \| "enabled" \| "disabled"` | `"auto"` | Virtual scrolling mode. "auto" activates above 5,000 rows |
| `selectable` | `boolean \| "single" \| "multi" \| "checkbox"` | `false` | Row selection mode. Under a coarse pointer `"multi"` shows the checkbox column too. |
| `showRowNumbers` | `boolean` | `false` | Show row number column |
| `showFooter` | `boolean` | `false` | Show footer aggregation row |
| `striped` | `boolean` | `true` | Alternating row backgrounds |
| `dense` | `boolean` | `false` | Compact row height (24px vs 32px) |
| `enableColumnReorder` | `boolean` | `true` | Allow column reorder by a header drag and by `Ctrl+Shift+Left` and `Right`. Only `false` turns it off. |
| `touchDrag` | `boolean` | `false` | A touch long press lifts a column by its header, and a finger that then moves drags it. Needs `gesturerecognizer.js`, and throws at creation without it. |
| `externalSort` | `boolean` | `false` | Disable built-in sorting (emit events only) |
| `externalFilter` | `boolean` | `false` | Disable built-in filtering (emit events only) |
| `height` | `string` | `"400px"` | Scroll container height |
| `emptyStateOptions` | `object` | — | Options for empty state display |
| `cssClass` | `string` | — | Additional CSS class on root |
| `adopt` | `boolean` | `false` | Adopts the read-only table in the container. See "A static page's table". |

### `DataGridColumn`

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `id` | `string` | *required* | Unique column identifier |
| `label` | `string` | *required* | Column header text |
| `width` | `number` | `120` | Column width in pixels |
| `minWidth` | `number` | `60` | Minimum column width |
| `maxWidth` | `number` | — | Maximum column width |
| `resizable` | `boolean` | `true` | Allow column resize |
| `sortable` | `boolean` | `true` | Allow sorting |
| `filterable` | `boolean` | `false` | Show filter in filter row |
| `filterType` | `"text" \| "select" \| "number-range" \| "date-range"` | `"text"` | Filter input type |
| `filterOptions` | `Array<{ value, label }>` | — | Options for select filter |
| `editable` | `boolean` | `false` | Allow inline cell editing |
| `editorType` | `"text" \| "number" \| "select" \| "date"` | `"text"` | Editor input type |
| `editorOptions` | `Array<{ value, label }>` | — | Options for select editor |
| `align` | `"left" \| "center" \| "right"` | `"left"` | Cell text alignment |
| `renderer` | `(cell, row, value) => void` | — | Custom cell renderer |
| `comparator` | `(a, b) => number` | — | Custom sort comparator |
| `aggregate` | `"sum" \| "avg" \| "count" \| "min" \| "max" \| Function` | — | Footer aggregation |
| `cssClass` | `string` | — | Additional CSS class on cells |
| `pinned` | `"left" \| "right"` | — | Pin column to side |
| `hidden` | `boolean` | `false` | Hide column |
| `sizeHint` | `"xs" \| "s" \| "m" \| "l" \| "xl"` | — | Initial size preset (xs=60, s=100, m=160, l=240, xl=360). Sets `width` and `minWidth` if not already specified |

### `DataGridRow`

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique row identifier |
| `data` | `Record<string, unknown>` | Row data keyed by column ID |
| `cssClass` | `string` | Additional CSS class on row |
| `disabled` | `boolean` | Disable selection and editing |

### Callbacks

| Callback | Signature | Description |
|----------|-----------|-------------|
| `onSort` | `(sorts: SortEntry[]) => void` | Sort state changed |
| `onFilter` | `(filters: Record<string, unknown>) => void` | Filter state changed |
| `onPageChange` | `(page: number, pageSize: number) => void` | Page or page size changed |
| `onCellEdit` | `(rowId, colId, oldValue, newValue) => boolean \| void` | Cell edit committed. Return `false` to reject |
| `onRowSelect` | `(selectedIds: string[]) => void` | Selection changed |
| `onRowClick` | `(row: DataGridRow) => void` | Row clicked |
| `onRowDoubleClick` | `(row: DataGridRow) => void` | Row double-clicked |
| `onColumnResize` | `(columnId, width) => void` | Column resized |
| `onColumnReorder` | `(columnId, newIndex) => void` | Column reordered |
| `onExport` | `(format: "csv") => void` | Export completed |

### Methods

| Method | Description |
|--------|-------------|
| `show(containerId)` | Render into a container element |
| `hide()` | Remove from DOM (preserves state) |
| `destroy()` | Clean up all resources |
| `getElement()` | Returns the root DOM element |
| `setRows(rows)` | Replace all row data |
| `addRow(row, index?)` | Add a row at optional index |
| `removeRow(rowId)` | Remove a row by ID |
| `updateRow(rowId, data)` | Merge data into a row |
| `getRow(rowId)` | Get a row by ID |
| `setTotalRowCount(count)` | Set total count for server-side mode |
| `getSelectedRows()` | Get selected row objects |
| `selectRow(rowId)` | Select a row |
| `deselectRow(rowId)` | Deselect a row |
| `selectAll()` | Select all rows on current page |
| `deselectAll()` | Deselect all rows |
| `setPage(page)` | Navigate to a page |
| `getPage()` | Get current page number |
| `getPageCount()` | Get total page count |
| `setPageSize(size)` | Change rows per page |
| `sort(columnId, direction?)` | Sort by column |
| `clearSort()` | Clear all sorts |
| `setFilter(columnId, value)` | Set a column filter |
| `clearFilters()` | Clear all filters |
| `refresh()` | Re-process data and re-render |
| `exportCSV(filename?)` | Export filtered/sorted data as CSV |
| `getColumns()` | Get column definitions (copy) |
| `showColumn(columnId)` | Un-hide a column |
| `hideColumn(columnId)` | Hide a column |
| `setColumnWidth(columnId, width)` | Set column width |
| `scrollToRow(rowId)` | Scroll a row into view |

## Features

- **Sorting** — Click header to sort (asc/desc/none). Shift+Click for multi-column sort.
- **Filtering** — Text search (250ms debounce), select dropdown, number range, date range.
- **Pagination** — Page buttons with ellipsis, page size dropdown, "Showing X-Y of Z" info.
- **Column resize** — Pointer-capture drag on header borders with min/max constraints.
- **Column reorder** — HTML5 drag-and-drop on header cells.
- **Row selection** — Single, multi (Ctrl/Shift+Click), or checkbox with select-all.
- **Inline editing** — Text, number, select, date editors. Enter/Tab commit, Escape cancel.
- **Virtual scrolling** — Auto-activates above 5,000 rows. DOM recycling for 100K+ rows.
- **Footer aggregation** — Sum, average, count, min, max, or custom function per column.
- **CSV export** — RFC 4180 compliant. Downloads filtered/sorted visible data.
- **Dense mode** — Compact 24px rows for high-density data display.
- **Row striping** — Alternating backgrounds for readability (enabled by default).

## Pointer and touch

- **Selecting more than one row.** A finger has no `Shift` or `Ctrl`, so under a coarse pointer `selectable: "multi"` shows the checkbox column, as `"checkbox"` does (`TOUCH_EXPERIENCE.md` section 6.4). The grid reads the pointer once, when it is created. A tap anywhere in a checkbox cell adds or removes its row, and a tap on the row itself still selects that row alone. With a mouse alone, `"multi"` looks as before.
- **Targets.** Under a coarse pointer rows are 44 px high, dense or not, and virtual scrolling places them 44 px apart. The checkbox column, the headers, the filters and the pagination controls are 44 px (section 7). Hover colors show only on a device with hover. A swipe on the grid scrolls it, and then the page, so a finger on a short grid still scrolls the page (#304).
- **Moving a column without a drag.** `Ctrl+Shift+Left` and `Right` move the focused cell's column one place, as a header drag does, so `onColumnReorder` hears it. Focus stays on the moved column (`TOUCH_EXPERIENCE.md` section 6.4 and section 8).
- **Touch drag.** `touchDrag: true` lifts a column by its header at a touch long press, and a finger that then moves drags it onto another header, as a mouse drag does (`TOUCH_EXPERIENCE.md` section 6.4). The lifted state shows at 500 ms, a label follows above the finger, and the page holds still while it is lifted. The grid scrolls sideways when the finger is within 48 px of its left or right edge. A resize edge, the row numbers and the checkbox column do not lift, and `enableColumnReorder: false` turns it off. The drop uses the mouse drop's position and checks, and calls `onColumnReorder`. A cancel puts everything back. With `longPressMenu` on too, a lift that lets go without moving opens the menu. A mouse keeps the HTML drag. It uses GestureRecognizer's `createLiftDrag`, so load `components/gesturerecognizer/gesturerecognizer.js` first, or the grid throws at creation.
- **Resizing.** A column edge declares `touch-action: pan-y`, and a finger takes the 44 px around it. A canceled resize puts the width back, and `onColumnResize` hears nothing (section 9, item 5).

## Keyboard

| Key | Action |
|-----|--------|
| Arrow keys | Navigate cells (2D grid pattern). ArrowUp from the first row reaches the header row |
| Home / End | First / last cell in row |
| Ctrl+Home / Ctrl+End | First / last body cell in grid |
| Enter / Space on a header | Sort by the column, as a click does. Shift adds it to the sort |
| Space | Toggle row selection |
| Enter / F2 | Start inline editing |
| Escape | Cancel editing |
| Tab / Shift+Tab | Next / previous editable cell (while editing) |
| Ctrl+A | Select all rows on page |

## Accessibility

- Full WAI-ARIA Grid pattern: `role="grid"`, `role="row"`, `role="columnheader"`, `role="gridcell"`
- `aria-sort` on sortable headers
- `aria-rowindex` on body rows
- Roving tabindex for single Tab stop
- Live region announcements for sort, filter, page, selection, and edit changes
- Checkbox `role="checkbox"` with `aria-checked` and `aria-label`
- Pagination `<nav>` with `aria-label="Pagination"` and `aria-current="page"`
