import { useState, useEffect, useCallback } from 'react';
import { useVSCodeApi } from './hooks/useVSCodeApi';
import { BlockList } from './components/BlockList';
import type { PromptDotMetadata, ExtensionToWebviewMessage } from './types';
import './App.css';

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
    return (
      <div className="app-loading">
        <div className="loading-spinner" />
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <div className="app">
      <BlockList metadata={metadata} onUpdate={updateMetadata} />
    </div>
  );
}

export default App;
