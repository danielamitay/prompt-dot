/**
 * Validation utilities for the webview.
 * Duplicated from src/validation.ts to avoid complex build setup.
 */

const RESERVED_WORDS = new Set([
  'break', 'case', 'catch', 'continue', 'debugger', 'default', 'delete',
  'do', 'else', 'finally', 'for', 'function', 'if', 'in', 'instanceof',
  'new', 'return', 'switch', 'this', 'throw', 'try', 'typeof', 'var',
  'void', 'while', 'with',
  'class', 'const', 'enum', 'export', 'extends', 'import', 'super',
  'implements', 'interface', 'let', 'package', 'private', 'protected',
  'public', 'static', 'yield',
  'null', 'true', 'false',
  'any', 'boolean', 'number', 'string', 'symbol', 'never', 'unknown',
  'async', 'await',
]);

export function isValidIdentifier(name: string): boolean {
  if (!name || name.length === 0) {
    return false;
  }
  const identifierPattern = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
  if (!identifierPattern.test(name)) {
    return false;
  }
  if (RESERVED_WORDS.has(name)) {
    return false;
  }
  return true;
}
