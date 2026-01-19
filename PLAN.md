# PromptDot Extension - Implementation Plan

## Overview

PromptDot is a VS Code extension that provides a notebook-like editing experience for `.prompt.ts` files. The file remains valid TypeScript on disk while offering a structured UI for managing prompt blocks.

**Key Principle**: The `<promptdot>` JSON metadata is the source of truth. The `<promptdot:generated>` TypeScript region is always regenerated from it.

---

## Phase 1: MVP (Now)

### 1.1 Project Structure

```
prompt-dot/
├── src/
│   ├── extension.ts              # Extension entry point
│   ├── PromptDotEditorProvider.ts # Custom editor provider
│   ├── parser.ts                 # Parse metadata from .prompt.ts files
│   ├── generator.ts              # Generate TS code from metadata
│   └── types.ts                  # Shared types
├── webview/
│   ├── src/
│   │   ├── App.tsx               # Main React app
│   │   ├── components/
│   │   │   ├── Block.tsx         # Single block component
│   │   │   ├── BlockList.tsx     # List of blocks with reorder
│   │   │   └── TextEditor.tsx    # Prompt text editor
│   │   ├── hooks/
│   │   │   └── useVSCodeApi.ts   # VS Code messaging hook
│   │   └── main.tsx              # React entry point
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── examples/                     # Example workspace for testing
│   ├── chat-agent.prompt.ts
│   └── simple.prompt.ts
├── .vscode/
│   ├── launch.json               # F5 opens examples/ with extension loaded
│   └── tasks.json
├── package.json                  # Extension manifest
├── tsconfig.json
├── esbuild.js                    # Extension bundler
├── .gitignore                    # Git ignores (out/, node_modules/, *.vsix, etc.)
├── .vscodeignore                 # Package ignores (src/, webview/src/, etc.)
└── README.md
```

### 1.2 File Format (Simplified for MVP)

```ts
// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "abc123",
//       "name": "",
//       "text": "You are a helpful assistant."
//     },
//     {
//       "id": "def456",
//       "name": "goals",
//       "text": "Your goals:\n- Be helpful\n- Be concise"
//     }
//   ]
// }
// </promptdot>

// <promptdot:generated>
export function goals(): string {
  return `Your goals:
- Be helpful
- Be concise`;
}

export function prompt(): string {
  return [
    `You are a helpful assistant.`,
    goals()
  ].join("\n\n");
}
// </promptdot:generated>
```

**MVP Rules:**
- Blocks with empty `name` are inlined into `prompt()` directly
- Blocks with a `name` get their own exported function
- Block `text` is a plain string (no template syntax yet, that comes with Phase 2)
- No inputs/variables yet (Phase 2)

### 1.3 Empty File Behavior (New File Setup)

When a user creates a new empty `*.prompt.ts` file and opens it:

1. Parser detects no `<promptdot>` markers
2. Extension initializes with default metadata: `{ schemaVersion: 1, blocks: [] }`
3. Webview shows empty block list with "Add Block" button
4. On first edit (adding a block), the full file structure is generated:
   - `<promptdot>` metadata section
   - `<promptdot:generated>` TypeScript section
5. File is now a valid `.prompt.ts` that works with imports

This ensures a smooth "new file" experience without requiring scaffolding commands.

### 1.4 Core Components

#### Parser (`src/parser.ts`)
- Find `<promptdot>` and `</promptdot>` markers
- Extract and parse JSON metadata
- Return metadata + line ranges for replacement
- Handle missing/malformed metadata gracefully (return empty blocks array)

#### Generator (`src/generator.ts`)
- Take metadata, produce TypeScript string
- Named blocks → exported functions
- Unnamed blocks → inlined in `prompt()`
- Deterministic output (stable ordering)

#### Editor Provider (`src/PromptDotEditorProvider.ts`)
- Implement `CustomTextEditorProvider`
- Load webview HTML with React app
- Handle message passing:
  - `init`: Send current metadata to webview
  - `update`: Receive changes, apply to document
  - `sync`: Re-send metadata when document changes externally

#### Webview UI (`webview/src/`)
- React app with block list
- Each block card:
  - Header: drag handle, name input (optional), duplicate/delete buttons
  - Body: text textarea
  - Footer: generated function signature preview (read-only), validation errors
- Add/remove/reorder blocks
- Updates sent to extension, written to file **only on save**

### 1.5 Extension Manifest (`package.json` contributions)

```json
{
  "contributes": {
    "customEditors": [
      {
        "viewType": "promptdot.editor",
        "displayName": "PromptDot Editor",
        "selector": [{ "filenamePattern": "*.prompt.ts" }],
        "priority": "default"
      }
    ],
    "commands": [
      {
        "command": "promptdot.openAsText",
        "title": "Open as Text",
        "icon": "$(code)"
      },
      {
        "command": "promptdot.openAsPromptDot",
        "title": "Open in PromptDot Editor",
        "icon": "$(notebook)"
      }
    ],
    "menus": {
      "editor/title": [
        {
          "command": "promptdot.openAsText",
          "when": "activeCustomEditorId == 'promptdot.editor'",
          "group": "navigation"
        },
        {
          "command": "promptdot.openAsPromptDot",
          "when": "resourceFilename =~ /\\.prompt\\.ts$/",
          "group": "navigation"
        }
      ]
    }
  }
}
```

### 1.6 Development Setup

#### F5 Launch Configuration (`.vscode/launch.json`)
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Run Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": [
        "--disable-other-extensions",
        "${workspaceFolder}/examples"
      ],
      "outFiles": ["${workspaceFolder}/out/**/*.js"],
      "preLaunchTask": "npm: build"
    }
  ]
}
```

This opens the `examples/` folder with only our extension loaded.

### 1.7 Cursor Compatibility (Built-in from start)

**What we're doing:**
1. Using only stable VS Code APIs (Custom Text Editor, webviews)
2. Providing "Open as Text" button in editor title bar
3. Providing "Open in PromptDot Editor" command for reopening

**Known Cursor Issue**: Files created by Cursor AI may not open in custom editors until opened as text first. Our fallback commands handle this.

### 1.8 File Update Strategy

**Write on save only:** The extension tracks changes in memory but only writes to the file when the user saves (Cmd+S / Ctrl+S). This prevents constant disk writes and gives users control.

**Marker replacement strategy:** When writing updates:
- Replace only the content between `<promptdot>` markers (metadata)
- Replace only the content between `<promptdot:generated>` markers (generated code)
- **Preserve anything outside these markers**

This allows users to add manual imports or other code outside the managed regions:
```ts
import { someHelper } from "./utils";  // ← preserved

// <promptdot>
// ...
// </promptdot>

// <promptdot:generated>
// ...
// </promptdot:generated>

// Custom code below is also preserved
```

### 1.9 Minimal Tests

Located in `src/test/`:

1. **Parser tests** (`parser.test.ts`)
   - Parses valid metadata
   - Returns empty blocks for missing metadata
   - Handles malformed JSON

2. **Generator tests** (`generator.test.ts`)
   - Generates correct TS for named blocks
   - Inlines unnamed blocks
   - Produces valid TypeScript

Run with: `npm test`

---

## Phase 2: Typed Inputs (Later)

### 2.1 Enhanced File Format

```ts
// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "abc123",
//       "name": "greeting",
//       "inputs": [
//         { "name": "userName", "type": "string" },
//         { "name": "isAdmin", "type": "boolean", "optional": true }
//       ],
//       "text": "Hello {{userName}}!\nAdmin: {{isAdmin}}"
//     }
//   ]
// }
// </promptdot>
```

### 2.2 Features

- **Inputs per block**: name, type, optional flag
- **Variable interpolation**: `{{varName}}` → `${varName}` in template literals
- **Global inputs panel**: Deduplicated inputs across all blocks
- **Conflict detection**: Show errors when same input name has different types
- **Type validation**: Use TypeScript compiler API to validate type expressions

### 2.3 Identifier Validation

Block names and input names must be valid TypeScript identifiers:
- Regex: `/^[A-Za-z_$][A-Za-z0-9_$]*$/`
- Disallow reserved words (`class`, `default`, `function`, `return`, etc.)
- Show inline validation errors in the UI

Note: Block `id` fields just need to be unique (UUID-style), not valid identifiers.

### 2.4 Generated Output

```ts
export type GreetingInputs = {
  userName: string;
  isAdmin?: boolean;
};

export function greeting({ userName, isAdmin }: GreetingInputs): string {
  return `Hello ${userName}!
Admin: ${isAdmin}`;
}

export type PromptInputs = {
  userName: string;
  isAdmin?: boolean;
};

export function prompt(inputs: PromptInputs): string {
  return [
    greeting({ userName: inputs.userName, isAdmin: inputs.isAdmin })
  ].join("\n\n");
}
```

---

## Phase 3: Custom Imports (Later)

### 3.1 Enhanced File Format

```ts
// <promptdot>
// {
//   "schemaVersion": 1,
//   "imports": [
//     { "from": "@my/types", "names": ["ISO3166Alpha2"], "typeOnly": true }
//   ],
//   "blocks": [...]
// }
// </promptdot>
```

### 3.2 Features

- **Imports UI section**: Add/remove imports in the editor
- **Type-only imports**: Toggle for `import type { ... }`
- **Use imported types**: Reference them in block input types

---

## Phase 4: Custom Block Separator (Later)

Currently blocks are joined with `\n\n`. Add support for customizing this:

```ts
// <promptdot>
// {
//   "schemaVersion": 1,
//   "separator": "\n---\n",  // or "\n" or custom string
//   "blocks": [...]
// }
// </promptdot>
```

- Default remains `\n\n` if not specified
- UI provides a text input or dropdown for common options
- Generated `prompt()` function uses the configured separator

---

## Phase 5: Conditional Blocks (Future)

Enable blocks that are conditionally included based on input values:

```ts
// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "abc123",
//       "name": "adminSection",
//       "condition": "isAdmin",  // Only included when isAdmin is truthy
//       "text": "You have admin privileges. You can..."
//     }
//   ]
// }
// </promptdot>
```

### Generated Output

```ts
export function prompt(inputs: PromptInputs): string {
  const parts: string[] = [];

  parts.push(`Base instructions...`);

  if (inputs.isAdmin) {
    parts.push(adminSection());
  }

  return parts.join("\n\n");
}
```

**Considerations:**
- Simple truthy check vs expression evaluation
- UI for setting conditions (dropdown of available inputs?)
- How conditions interact with optional inputs

---

## Phase 6: Prompt Composition (Future)

Enable referencing blocks from other `.prompt.ts` files.

### Recursive Schema Design

To support nesting (blocks containing blocks, prompts used as blocks), the schema should evolve to be recursive:

```ts
// Current (MVP): text is a string
{ "id": "...", "text": "plain text" }

// Future: content is an array of content items
{
  "id": "...",
  "content": [
    { "type": "text", "value": "Some text" },
    { "type": "ref", "path": "./shared.prompt.ts#safety" },
    { "type": "ref", "path": "./persona.prompt.ts" }  // Reference entire prompt
  ]
}
```

This allows:
- Inline text mixed with references
- Prompts used as blocks in other prompts
- Arbitrary nesting depth

### Example

```ts
// <promptdot>
// {
//   "schemaVersion": 2,
//   "blocks": [
//     {
//       "id": "abc123",
//       "content": [
//         { "type": "ref", "path": "./shared.prompt.ts#safety" },
//         { "type": "text", "value": "Additional context..." }
//       ]
//     }
//   ]
// }
// </promptdot>
```

**Use cases:**
- Shared safety/compliance blocks across multiple prompts
- Reusable persona definitions
- Centralized moderation rules that update everywhere

**Considerations:**
- How to handle inputs from referenced blocks (bubble up)
- Circular reference detection
- UI for browsing/selecting available blocks
- Schema migration from v1 to v2

---

## Phase 7: Python Support (Future)

Support `.prompt.py` files with the same editing experience.

### Architecture: Generic Parser + Pluggable Generators

The core parsing logic should be language-agnostic:

```
┌─────────────────┐
│  .prompt.ts     │──┐
│  .prompt.py     │──┼──▶ Generic Parser ──▶ PromptDot AST
│  .prompt.go     │──┘           │
└─────────────────┘              │
                                 ▼
                    ┌────────────────────────┐
                    │   Output Generators    │
                    ├────────────────────────┤
                    │ • TypeScript Generator │
                    │ • Python Generator     │
                    │ • (future: Go, etc.)   │
                    └────────────────────────┘
```

**Key insight:** The `<promptdot>` metadata format is the same across languages. Only the generated code section differs.

### Python-specific considerations

- Type hints: `str`, `bool`, `Optional[str]`
- Generated functions use f-strings or `.format()`
- Same webview UI, different file extension trigger

**Implementation approach:**
1. Extract parser into shared module
2. Create `Generator` interface
3. Implement `TypeScriptGenerator` (refactor from MVP)
4. Implement `PythonGenerator`
5. Register `.prompt.py` in `customEditors` selector

---

## Implementation Order (Phase 1)

1. **Scaffold project structure**
   - package.json with extension manifest
   - tsconfig, esbuild config
   - Basic .vscode/launch.json and tasks.json
   - .gitignore (out/, node_modules/, *.vsix, .vscode-test/, *.tsbuildinfo, .DS_Store)
   - .vscodeignore (src/, webview/src/, **/*.ts, **/*.map, node_modules/)

2. **Implement parser and generator**
   - Core logic without UI
   - Add minimal tests

3. **Create custom editor provider**
   - Webview setup with placeholder HTML
   - Message passing infrastructure

4. **Build React webview**
   - Vite setup
   - Block list with add/remove
   - Text editing per block
   - Name editing per block

5. **Wire everything together**
   - Init flow: file → parser → webview
   - Update flow: webview → generator → file
   - External edit handling

6. **Add example files**
   - Simple example
   - Multi-block example

7. **Polish for open source**
   - README with usage instructions

---

## Questions Resolved

| Question | Decision |
|----------|----------|
| UI Framework | React + Vite |
| Unnamed blocks | Allowed, inlined into `prompt()` |
| Block text format | Plain string (no template syntax in MVP) |
| Inputs in MVP | No, deferred to Phase 2 |
| Custom imports | Deferred to Phase 3 |
| Block separator | Default `\n\n`, custom separator in Phase 4 |
| Conditional blocks | Future consideration (Phase 5) |
| Prompt composition | Future consideration (Phase 6) |
| Python support | Future - pluggable generators (Phase 7) |
| Cursor compatibility | Built-in from start via fallback commands |
| Tests | Minimal: parser + generator only |
| Location | This repo (`prompt-dot`) |
| Empty file behavior | Auto-initialize with empty blocks array |

---

## Future Implementation Tasks

These are implementation details to address as we build:

### Multiple Editor Instances
VS Code can have multiple webview panels for the same document (split views). When this happens:
- Track `uri → Set<WebviewPanel>`
- Broadcast updates to all panels for the same document
- Handle panel disposal cleanup

### Webview Security
Follow VS Code webview best practices:
- Restrict `localResourceRoots` to only necessary paths
- Add CSP (Content Security Policy) meta tag
- Use nonce for inline scripts if needed
- Avoid `eval()` and similar

### External Edit Sync
If user edits the file in text mode and reopens in PromptDot editor:
- Re-parse metadata on editor open
- Handle parse errors gracefully (show error state, offer "Open as Text")

---

## Notes for Open Source

- Clear README explaining the concept
- Example files that demonstrate the format
- Extension published to VS Code Marketplace (and Open VSX for Cursor/others)
