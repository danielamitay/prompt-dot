/**
 * Shared types for the webview.
 * Duplicated from src/types.ts to avoid complex build setup.
 */

export interface BlockInput {
  name: string;
  type: string;
  optional?: boolean;
}

export interface Block {
  id: string;
  name: string;
  text: string;
  inputs?: BlockInput[];
}

export interface PromptDotMetadata {
  schemaVersion: 1;
  blocks: Block[];
}

export type ExtensionToWebviewMessage =
  | { type: 'init'; metadata: PromptDotMetadata }
  | { type: 'sync'; metadata: PromptDotMetadata };

export type WebviewToExtensionMessage =
  | { type: 'ready' }
  | { type: 'update'; metadata: PromptDotMetadata };
