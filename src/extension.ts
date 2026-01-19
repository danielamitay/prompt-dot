import * as vscode from 'vscode';
import { PromptDotEditorProvider } from './PromptDotEditorProvider';

export function activate(context: vscode.ExtensionContext) {
  // Register the custom editor provider
  context.subscriptions.push(PromptDotEditorProvider.register(context));

  // Register "Open as Text" command
  context.subscriptions.push(
    vscode.commands.registerCommand('promptdot.openAsText', () => {
      const activeEditor = vscode.window.activeTextEditor;
      if (activeEditor) {
        vscode.commands.executeCommand(
          'vscode.openWith',
          activeEditor.document.uri,
          'default'
        );
      } else {
        // Try to get the active custom editor's document
        const tabGroups = vscode.window.tabGroups;
        const activeTab = tabGroups.activeTabGroup.activeTab;
        if (activeTab?.input && typeof activeTab.input === 'object' && 'uri' in activeTab.input) {
          const uri = (activeTab.input as { uri: vscode.Uri }).uri;
          vscode.commands.executeCommand('vscode.openWith', uri, 'default');
        }
      }
    })
  );

  // Register "Open in PromptDot Editor" command
  context.subscriptions.push(
    vscode.commands.registerCommand('promptdot.openAsPromptDot', () => {
      const activeEditor = vscode.window.activeTextEditor;
      if (activeEditor) {
        vscode.commands.executeCommand(
          'vscode.openWith',
          activeEditor.document.uri,
          PromptDotEditorProvider.viewType
        );
      }
    })
  );

  console.log('PromptDot extension activated');
}

export function deactivate() {}
