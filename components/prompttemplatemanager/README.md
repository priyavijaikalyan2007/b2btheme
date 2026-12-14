# PromptTemplateManager

Two-pane CRUD interface for creating, editing, organising, and testing prompt templates with `{{variable}}` extraction, preview, tags, categories, and import/export.

## Assets

| File | Purpose |
|------|---------|
| `prompttemplatemanager.ts` | TypeScript source |
| `prompttemplatemanager.scss` | Component styles |
| `prompttemplatemanager.js` | Compiled JS (IIFE-wrapped) |
| `prompttemplatemanager.css` | Compiled CSS |

## Usage

```html
<link rel="stylesheet" href="components/prompttemplatemanager/prompttemplatemanager.css">
<script src="components/splitlayout/splitlayout.js"></script>
<script src="components/prompttemplatemanager/prompttemplatemanager.js"></script>
```

### Basic

```javascript
var manager = createPromptTemplateManager({
    templates: [
        {
            id: "tpl-1",
            name: "Customer Support",
            content: "You are a support agent for {{company}}. Help {{customer}} with: {{issue}}",
            category: "Support",
            tags: ["support", "customer"],
            version: 1
        }
    ],
    categories: ["Support", "Sales", "Engineering"],
    onSave: function(tpl) {
        console.log("Saving:", tpl);
        return Promise.resolve(tpl);
    },
    onDelete: function(id) {
        console.log("Deleting:", id);
        return Promise.resolve(true);
    }
}, "my-container");
```

### Read-Only Mode

```javascript
var manager = createPromptTemplateManager({
    templates: myTemplates,
    readOnly: true
}, "container");
```

### Use a Template

Pass `onUse` to show a **Use** button in the template header. The user picks a template, fills in its variables and presses Use. `onUse` then receives the template with its variables filled in. The button shows in a read-only library too, because a read-only library is the main case.

```javascript
var manager = createPromptTemplateManager({
    templates: myTemplates,
    readOnly: true,
    onUse: function(use) {
        // use = { id, name, content, variables }
        // content is the prompt with each {{variable}} replaced, as the preview shows it.
        sendPrompt(use.content);
    }
}, "container");
```

Without `onUse`, and with nothing subscribed to the `"use"` channel, there is no Use button, and the header is as before. Over A2UI the adapter listens on every channel, so the button always shows there. The agent hears it as `onUse`.

## Interfaces

### PromptVariable

```typescript
interface PromptVariable {
    name: string;
    defaultValue?: string;
    description?: string;
    type?: "text" | "number" | "select" | "textarea";
    options?: string[];
    required?: boolean;
}
```

### PromptTemplate

```typescript
interface PromptTemplate {
    id: string;
    name: string;
    description?: string;
    content: string;
    category?: string;
    tags?: string[];
    variables?: PromptVariable[];
    version?: number;
    createdAt?: string;
    updatedAt?: string;
    author?: string;
    metadata?: Record<string, unknown>;
}
```

### PromptTemplateManagerOptions

```typescript
interface PromptTemplateManagerOptions {
    templates?: PromptTemplate[];
    categories?: string[];
    showPreview?: boolean;           // Default: true
    showVariableEditor?: boolean;    // Default: true
    showImportExport?: boolean;      // Default: true
    showSearch?: boolean;            // Default: true
    editorHeight?: string;           // Default: "300px"
    listWidth?: number;              // Default: 300
    height?: string;                 // Default: "600px"
    readOnly?: boolean;              // Default: false
    cssClass?: string;
    onSave?: (template: PromptTemplate) => Promise<PromptTemplate>;
    onDelete?: (templateId: string) => Promise<boolean>;
    onDuplicate?: (template: PromptTemplate) => Promise<PromptTemplate>;
    onPreview?: (content: string, variables: Record<string, string>) => Promise<string>;
    onLoadTemplates?: () => Promise<PromptTemplate[]>;
    onSelect?: (template: PromptTemplate) => void;
    onChange?: (template: PromptTemplate) => void;
    onUse?: (use: PromptTemplateUse) => void;   // Shows the Use button
}

interface PromptTemplateUse {
    id: string;
    name: string;
    content: string;                      // The prompt, filled in
    variables: Record<string, string>;    // The filled values
}
```

## API

| Method | Description |
|--------|-------------|
| `show(containerId)` | Mount into a container element |
| `hide()` | Remove from DOM, preserve state |
| `destroy()` | Full cleanup |
| `getElement()` | Returns the root DOM element |
| `getTemplates()` | Returns a copy of all templates |
| `setTemplates(templates)` | Replace all templates |
| `getSelectedTemplate()` | Returns the selected template or null |
| `selectTemplate(id)` | Select a template by ID |
| `createTemplate()` | Create and select a new blank template |
| `deleteTemplate(id)` | Delete a template by ID |
| `duplicateTemplate(id)` | Duplicate a template by ID |
| `exportTemplates()` | Export all templates as JSON download |
| `importTemplates(json)` | Import templates from JSON string |
| `refresh()` | Reload via onLoadTemplates callback |
| `getPreviewContent(variables?)` | Get substituted preview text |
| `createPromptTemplateManager(opts, id)` | Create, show, and return instance |

## Pointer and touch

`TOUCH_EXPERIENCE.md` section 6.3 applies to the editor's text, which belongs to the operating system.

- **A narrow manager stacks its panes.** Below 600 px of its own width, the list sits above the editor (#181). Above it, the panes sit side by side.
- **The divider resizes the list**, its width side by side and its height stacked, with the mouse, a pen or one finger. The page still scrolls across the drag (`touch-action: pan-y` side by side, `pan-x` stacked). A cancel, such as a call during the drag, puts the size back.
- **The list's size** is the custom property `--promptmanager-list-width`, from `listWidth`, or `--promptmanager-list-height` when stacked. Its least size is 200 px wide or 120 px high.
- **Targets.** Under a coarse pointer, the header's buttons and the list's items are 44 px. The divider and a tag's remove cross keep their size with a 44 px hit area. Hover colors show only on a device with hover.

## Keyboard

| Key | Action |
|-----|--------|
| Ctrl+S | Save current template |
| Ctrl+N | Create new template |
| Ctrl+P | Toggle preview |
| Enter / Comma | Add tag (in tags input) |
| Backspace | Remove last tag (when tags input empty) |
| Escape | Clear search / return focus to list |

## Variable Extraction

Templates use `{{variableName}}` syntax. Variables are extracted automatically from content using `/\{\{(\w+)\}\}/g`. Detected variables appear as editable fields below the prompt editor.

## Dependencies

- **Required:** Bootstrap 5 CSS, Bootstrap Icons, SplitLayout component
