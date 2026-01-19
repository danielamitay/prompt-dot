# PromptDot

A VS Code extension that provides a notebook-like editing experience for `.prompt.ts` files.

## Overview

PromptDot lets you write and manage AI prompts in a structured, visual way while keeping the files as valid TypeScript on disk. This means:

- **Visual editing** - Manage prompt blocks in a notebook-like UI
- **Type-safe** - Files are valid TypeScript that can be imported and used
- **Version control friendly** - Plain text files work great with git

## File Format

PromptDot files (`.prompt.ts`) contain two sections:

1. **Metadata** - JSON stored in comments that describes your prompt blocks
2. **Generated code** - TypeScript functions generated from the metadata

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

### Block Types

- **Unnamed blocks** (empty `name`) - Inlined directly into the `prompt()` function
- **Named blocks** - Generate their own exported function that can be reused

## Usage

1. Create a new file with the `.prompt.ts` extension
2. The PromptDot editor opens automatically
3. Add blocks using the "Add Block" button
4. Edit block text and optionally give blocks names
5. Save to update the generated TypeScript code

### Using in Your Code

Import and use your prompts:

```ts
import { prompt, goals } from "./my-prompt.prompt";

// Get the full prompt
const systemPrompt = prompt();

// Or use individual blocks
const goalSection = goals();
```

## Commands

- **Open as Text** - Switch to the standard text editor
- **Open in PromptDot Editor** - Switch back to the visual editor

## Development

```bash
# Install dependencies
npm install
cd webview && npm install

# Build
npm run build

# Run tests
npm test

# Watch mode (extension only)
npm run watch
```

Press F5 in VS Code to launch the extension in a development host with the `examples/` folder loaded.

## License

MIT
