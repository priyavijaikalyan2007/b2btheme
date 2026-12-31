# Bug report: FileExplorer draws only bare Bootstrap icons, and ignores a Name column's render function

**Reported:** 31 December 2026, by the knobby.io apps team (`~/Work/knobby/apps`, branch `fix/explorer-icons-from-api`)
**Component:** FileExplorer, `components/fileexplorer/fileexplorer.ts` (`getFileIcon`, `buildNameCell`, `buildDetailCell`, and the grid and list items)
**Read at:** theme commit `09922368`

## What happens

The Explorer page lists a folder's contents with FileExplorer in the detail view. Every row shows FileExplorer's own folder or file icon. The page cannot show the icon the API chose for an item: a building for an organizational unit, a trash can for the Trash, a person for My Assets, or the ontology's icon for an item type.

There are two causes.

1. **A Name column's `render` function is never called.** `buildDetailCell` handles `col.id === "name"` before it looks at `col.render`, so the Name column always gets `buildNameCell`. The README's column table describes `render` as a "Custom cell renderer" and does not say that the Name column is an exception. The apps pass a `render` for Name that draws the icon in a chip of the item type's theme group, as the Explorer sidebar does, and it never shows.
2. **`FileNode.icon` takes only a bare Bootstrap name.** `buildNameCell` and the grid and list items create the icon with the classes `["bi", iconClass, ...]`.
   - A full class such as `bi bi-building` has a space in it, so adding it as one class throws `InvalidCharacterError`.
   - A Fluent UI or Outcrop class, such as `fluent-ui-folder-16-color` or `outcrop-diagram-16-color`, gets `bi` added in front, and draws nothing.

   The README's field table says `icon` is a "Bootstrap Icons class override", so this matches the README. But other theme components, such as ContextMenu, take a whole class of any family the theme serves. The API sends a whole class, and from now on that class may be Fluent UI or Outcrop.

## Measured

Explorer page, Playwright test tenant, detail view at the tenant's root:

| Row | Type | Icon the API sent | Icon drawn |
| :--- | :--- | :--- | :--- |
| Engineering | Organizational Unit | `bi bi-building` | `bi bi-folder-fill` |
| My Assets | Folder (system) | `bi bi-person` | `bi bi-folder-fill` |
| Trash | Folder (system) | `bi bi-trash` | `bi bi-folder-fill` |

The page passes no `icon` today, because a full class throws (cause 2).

## The fix we ask for

1. Call a Name column's `render` when one is given, as for every other column. Keep `buildNameCell` as the default when there is none. Then the name cell's `title`, sorting and selection still work as now.
2. Take `FileNode.icon` as a whole class, of any family the theme serves, in the grid, list and detail views. For example, split it on spaces, or set it with `className`, and stop adding `bi` in front. A bare Bootstrap name such as `bi-folder` could still work, for the pages that pass one now.

Either fix lets the Explorer page show the API's icon. Fix 2 also helps every other page that uses FileExplorer.

## Tests we suggest

- A Name column with a `render` function: the cell holds what `render` returned.
- `icon: "bi bi-building"`: the icon element has the classes `bi` and `bi-building`, and nothing throws.
- `icon: "fluent-ui-folder-16-color"`: the icon element has that class and no `bi` class.

## What the apps do until then

Nothing. The apps add no workaround. The Explorer page's list keeps FileExplorer's folder and file icons until the theme takes a whole class, or calls the Name column's `render`. The Explorer sidebar already draws the API's icons.
