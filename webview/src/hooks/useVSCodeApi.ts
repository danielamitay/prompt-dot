import { useMemo } from 'react';

interface VSCodeApi {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VSCodeApi;

let vscodeApi: VSCodeApi | null = null;

/**
 * Hook to access the VS Code webview API.
 * The API is acquired once and cached for subsequent calls.
 */
export function useVSCodeApi(): VSCodeApi {
  return useMemo(() => {
    if (!vscodeApi) {
      vscodeApi = acquireVsCodeApi();
    }
    return vscodeApi;
  }, []);
}
