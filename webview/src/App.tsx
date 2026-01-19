import { useState, useEffect, useCallback } from 'react';
import { useVSCodeApi } from './hooks/useVSCodeApi';
import type { PromptDotMetadata, ExtensionToWebviewMessage } from './types';

function App() {
  const vscode = useVSCodeApi();
  const [metadata, setMetadata] = useState<PromptDotMetadata | null>(null);

  useEffect(() => {
    // Handle messages from the extension
    const handleMessage = (event: MessageEvent<ExtensionToWebviewMessage>) => {
      const message = event.data;
      switch (message.type) {
        case 'init':
        case 'sync':
          setMetadata(message.metadata);
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    // Signal that we're ready to receive data
    vscode.postMessage({ type: 'ready' });

    return () => window.removeEventListener('message', handleMessage);
  }, [vscode]);

  const updateMetadata = useCallback(
    (newMetadata: PromptDotMetadata) => {
      setMetadata(newMetadata);
      vscode.postMessage({ type: 'update', metadata: newMetadata });
    },
    [vscode]
  );

  if (!metadata) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="app">
      <h2>PromptDot Editor</h2>
      <p>Blocks: {metadata.blocks.length}</p>
      <pre>{JSON.stringify(metadata, null, 2)}</pre>
      <button
        onClick={() => {
          const newBlock = {
            id: crypto.randomUUID(),
            name: '',
            text: 'New block',
          };
          updateMetadata({
            ...metadata,
            blocks: [...metadata.blocks, newBlock],
          });
        }}
      >
        Add Block
      </button>
    </div>
  );
}

export default App;
