import * as vscode from 'vscode';
import { parse } from './parser';
import { generateMetadataSection, generateCodeSection } from './generator';
import {
  PromptDotMetadata,
  ExtensionToWebviewMessage,
  WebviewToExtensionMessage,
} from './types';

export class PromptDotEditorProvider implements vscode.CustomTextEditorProvider {
  public static readonly viewType = 'promptdot.editor';

  private readonly webviews = new Map<string, Set<vscode.WebviewPanel>>();

  constructor(private readonly context: vscode.ExtensionContext) {}

  public static register(context: vscode.ExtensionContext): vscode.Disposable {
    const provider = new PromptDotEditorProvider(context);
    return vscode.window.registerCustomEditorProvider(
      PromptDotEditorProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: true,
      }
    );
  }

  public async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    // Track this webview panel
    const uri = document.uri.toString();
    if (!this.webviews.has(uri)) {
      this.webviews.set(uri, new Set());
    }
    this.webviews.get(uri)!.add(webviewPanel);

    // Setup webview
    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.context.extensionUri, 'webview', 'dist'),
      ],
    };

    webviewPanel.webview.html = this.getHtmlForWebview(webviewPanel.webview);

    // In-memory metadata state
    let currentMetadata: PromptDotMetadata;

    // Parse initial document
    const parseResult = parse(document.getText());
    currentMetadata = parseResult.metadata;

    // Handle messages from the webview
    webviewPanel.webview.onDidReceiveMessage(
      async (message: WebviewToExtensionMessage) => {
        switch (message.type) {
          case 'ready':
            // Webview is ready, send initial data
            this.postMessage(webviewPanel, {
              type: 'init',
              metadata: currentMetadata,
            });
            break;

          case 'update':
            // Webview sent updated metadata
            currentMetadata = message.metadata;
            await this.updateDocument(document, currentMetadata);
            // Sync to other webviews for the same document
            this.broadcastToOtherPanels(uri, webviewPanel, {
              type: 'sync',
              metadata: currentMetadata,
            });
            break;
        }
      }
    );

    // Handle document changes from external sources
    const changeSubscription = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === uri && e.contentChanges.length > 0) {
        // Re-parse and sync to webview
        const newParseResult = parse(e.document.getText());
        currentMetadata = newParseResult.metadata;
        this.postMessage(webviewPanel, {
          type: 'sync',
          metadata: currentMetadata,
        });
      }
    });

    // Clean up when the panel is closed
    webviewPanel.onDidDispose(() => {
      changeSubscription.dispose();
      this.webviews.get(uri)?.delete(webviewPanel);
      if (this.webviews.get(uri)?.size === 0) {
        this.webviews.delete(uri);
      }
    });
  }

  private postMessage(
    panel: vscode.WebviewPanel,
    message: ExtensionToWebviewMessage
  ): void {
    panel.webview.postMessage(message);
  }

  private broadcastToOtherPanels(
    uri: string,
    sourcePanel: vscode.WebviewPanel,
    message: ExtensionToWebviewMessage
  ): void {
    const panels = this.webviews.get(uri);
    if (panels) {
      for (const panel of panels) {
        if (panel !== sourcePanel) {
          this.postMessage(panel, message);
        }
      }
    }
  }

  private async updateDocument(
    document: vscode.TextDocument,
    metadata: PromptDotMetadata
  ): Promise<void> {
    const edit = new vscode.WorkspaceEdit();
    const content = document.getText();
    const parseResult = parse(content);

    const newMetadataSection = generateMetadataSection(metadata);
    const newCodeSection = generateCodeSection(metadata);

    if (parseResult.metadataStartLine === -1) {
      // No existing markers - replace entire document
      const fullRange = new vscode.Range(
        document.positionAt(0),
        document.positionAt(content.length)
      );
      edit.replace(document.uri, fullRange, `${newMetadataSection}\n\n${newCodeSection}\n`);
    } else {
      // Replace metadata section
      const metadataRange = new vscode.Range(
        new vscode.Position(parseResult.metadataStartLine, 0),
        new vscode.Position(
          parseResult.metadataEndLine,
          document.lineAt(parseResult.metadataEndLine).text.length
        )
      );
      edit.replace(document.uri, metadataRange, newMetadataSection);

      // Replace or insert generated section
      if (parseResult.generatedStartLine !== -1) {
        const generatedRange = new vscode.Range(
          new vscode.Position(parseResult.generatedStartLine, 0),
          new vscode.Position(
            parseResult.generatedEndLine,
            document.lineAt(parseResult.generatedEndLine).text.length
          )
        );
        edit.replace(document.uri, generatedRange, newCodeSection);
      } else {
        // Insert generated section after metadata
        const insertPosition = new vscode.Position(parseResult.metadataEndLine + 1, 0);
        edit.insert(document.uri, insertPosition, `\n${newCodeSection}\n`);
      }
    }

    await vscode.workspace.applyEdit(edit);
  }

  private getHtmlForWebview(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'webview', 'dist', 'index.js')
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'webview', 'dist', 'index.css')
    );

    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <link rel="stylesheet" href="${styleUri}">
  <title>PromptDot Editor</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
