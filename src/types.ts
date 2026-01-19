/**
 * A single block in a PromptDot file.
 */
export interface Block {
  /** Unique identifier for the block (UUID-style) */
  id: string;
  /** Optional name for the block. If provided, generates a named function. */
  name: string;
  /** The prompt text content */
  text: string;
}

/**
 * The metadata stored in the <promptdot> section of a .prompt.ts file.
 */
export interface PromptDotMetadata {
  schemaVersion: 1;
  blocks: Block[];
}

/**
 * Result from parsing a .prompt.ts file.
 */
export interface ParseResult {
  metadata: PromptDotMetadata;
  /** Start line of the <promptdot> section (0-indexed), or -1 if not found */
  metadataStartLine: number;
  /** End line of the <promptdot> section (0-indexed), or -1 if not found */
  metadataEndLine: number;
  /** Start line of the <promptdot:generated> section (0-indexed), or -1 if not found */
  generatedStartLine: number;
  /** End line of the <promptdot:generated> section (0-indexed), or -1 if not found */
  generatedEndLine: number;
}

// Message types for extension <-> webview communication

export type ExtensionToWebviewMessage =
  | { type: 'init'; metadata: PromptDotMetadata }
  | { type: 'sync'; metadata: PromptDotMetadata };

export type WebviewToExtensionMessage =
  | { type: 'ready' }
  | { type: 'update'; metadata: PromptDotMetadata };
