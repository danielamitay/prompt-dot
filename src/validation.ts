/**
 * Validation utilities for PromptDot.
 */

/**
 * TypeScript/JavaScript reserved words that cannot be used as identifiers.
 */
export const RESERVED_WORDS = new Set([
  // JavaScript reserved words
  'break', 'case', 'catch', 'continue', 'debugger', 'default', 'delete',
  'do', 'else', 'finally', 'for', 'function', 'if', 'in', 'instanceof',
  'new', 'return', 'switch', 'this', 'throw', 'try', 'typeof', 'var',
  'void', 'while', 'with',
  // Strict mode reserved
  'class', 'const', 'enum', 'export', 'extends', 'import', 'super',
  'implements', 'interface', 'let', 'package', 'private', 'protected',
  'public', 'static', 'yield',
  // Literals
  'null', 'true', 'false',
  // TypeScript reserved
  'any', 'boolean', 'number', 'string', 'symbol', 'never', 'unknown',
  'async', 'await',
]);

/**
 * Checks if a string is a valid TypeScript identifier.
 * Rules:
 * - Must start with a letter, underscore, or dollar sign
 * - Can contain letters, digits, underscores, or dollar signs
 * - Cannot be a reserved word
 */
export function isValidIdentifier(name: string): boolean {
  if (!name || name.length === 0) {
    return false;
  }

  // Check if it matches valid identifier pattern
  const identifierPattern = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
  if (!identifierPattern.test(name)) {
    return false;
  }

  // Check if it's a reserved word
  if (RESERVED_WORDS.has(name)) {
    return false;
  }

  return true;
}
