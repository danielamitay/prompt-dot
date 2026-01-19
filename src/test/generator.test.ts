import { describe, it, expect } from 'vitest';
import {
  generateMetadataSection,
  generateCodeSection,
  generateFile,
} from '../generator';
import { PromptDotMetadata } from '../types';

describe('generator', () => {
  describe('generateMetadataSection', () => {
    it('should generate commented JSON', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [],
      };

      const result = generateMetadataSection(metadata);

      expect(result).toContain('// <promptdot>');
      expect(result).toContain('// </promptdot>');
      expect(result).toContain('// {');
      expect(result).toContain('//   "schemaVersion": 1');
    });
  });

  describe('generateCodeSection', () => {
    it('should generate empty prompt for no blocks', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('// <promptdot:generated>');
      expect(result).toContain('// </promptdot:generated>');
      expect(result).toContain('export function prompt(): string {');
      expect(result).toContain('return "";');
    });

    it('should generate named block functions', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'abc', name: 'greeting', text: 'Hello world' },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('export function greeting(): string {');
      expect(result).toContain('return `Hello world`;');
      expect(result).toContain('greeting()');
    });

    it('should inline unnamed blocks in prompt()', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'abc', name: '', text: 'You are a helpful assistant.' },
        ],
      };

      const result = generateCodeSection(metadata);

      // Should NOT generate a standalone function for unnamed block
      expect(result).not.toContain('export function (): string');

      // Should inline in prompt()
      expect(result).toContain('`You are a helpful assistant.`');
    });

    it('should handle mixed named and unnamed blocks', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'abc', name: '', text: 'You are a helpful assistant.' },
          { id: 'def', name: 'goals', text: 'Your goals:\n- Be helpful' },
        ],
      };

      const result = generateCodeSection(metadata);

      // Named block function
      expect(result).toContain('export function goals(): string {');

      // Prompt function with both inline and function call
      expect(result).toContain('`You are a helpful assistant.`');
      expect(result).toContain('goals()');
    });

    it('should escape special characters in template literals', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'abc', name: 'code', text: 'Use `backticks` and ${vars}' },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('\\`backticks\\`');
      expect(result).toContain('\\${vars}');
    });

    it('should escape backslashes', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'abc', name: 'path', text: 'C:\\Users\\name' },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('C:\\\\Users\\\\name');
    });

    it('should convert {{var}} interpolation to ${var}', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('Hello ${userName}!');
      expect(result).not.toContain('{{userName}}');
    });

    it('should generate input types for blocks with inputs', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [
              { name: 'userName', type: 'string' },
              { name: 'isAdmin', type: 'boolean', optional: true },
            ],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('export type GreetingInputs = {');
      expect(result).toContain('userName: string;');
      expect(result).toContain('isAdmin?: boolean;');
    });

    it('should generate function with destructured inputs', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('export function greeting({ userName }: GreetingInputs): string {');
    });

    it('should generate PromptInputs type when blocks have inputs', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('export type PromptInputs = {');
      expect(result).toContain('export function prompt(inputs: PromptInputs): string {');
    });

    it('should pass inputs to named block functions in prompt()', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [
              { name: 'userName', type: 'string' },
              { name: 'isAdmin', type: 'boolean' },
            ],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      expect(result).toContain('greeting({ userName: inputs.userName, isAdmin: inputs.isAdmin })');
    });

    it('should aggregate inputs from multiple blocks', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
          {
            id: 'def',
            name: 'farewell',
            text: 'Goodbye {{userName}}, count: {{count}}',
            inputs: [
              { name: 'userName', type: 'string' },
              { name: 'count', type: 'number' },
            ],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      // PromptInputs should have both userName and count
      expect(result).toContain('export type PromptInputs = {');
      expect(result).toMatch(/PromptInputs[\s\S]*userName: string/);
      expect(result).toMatch(/PromptInputs[\s\S]*count: number/);
    });

    it('should handle blocks without inputs alongside blocks with inputs', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: 'intro',
            text: 'Welcome to the app!',
          },
          {
            id: 'def',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      // intro should not have inputs type
      expect(result).not.toContain('IntroInputs');
      expect(result).toContain('export function intro(): string {');

      // greeting should have inputs
      expect(result).toContain('export type GreetingInputs = {');
      expect(result).toContain('export function greeting({ userName }: GreetingInputs): string {');

      // prompt() should still have inputs
      expect(result).toContain('export type PromptInputs = {');
      expect(result).toContain('intro()');
      expect(result).toContain('greeting({ userName: inputs.userName })');
    });

    it('should use inputs. prefix for interpolation in unnamed inlined blocks', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: '',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      // Inlined block should use inputs.userName, not just userName
      expect(result).toContain('`Hello ${inputs.userName}!`');
      expect(result).not.toContain('`Hello ${userName}!`');
    });

    it('should use inputs. prefix for mixed named and unnamed blocks with inputs', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          {
            id: 'abc',
            name: '',
            text: 'Welcome {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
          {
            id: 'def',
            name: 'greeting',
            text: 'Hello {{userName}}!',
            inputs: [{ name: 'userName', type: 'string' }],
          },
        ],
      };

      const result = generateCodeSection(metadata);

      // Named function should use destructured parameter
      expect(result).toContain('export function greeting({ userName }: GreetingInputs)');
      expect(result).toContain('return `Hello ${userName}!`');

      // Inlined block in prompt() should use inputs. prefix
      expect(result).toContain('`Welcome ${inputs.userName}!`');
    });
  });

  describe('generateFile', () => {
    it('should generate a complete valid file', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'abc', name: '', text: 'You are a helpful assistant.' },
          { id: 'def', name: 'goals', text: 'Your goals:\n- Be helpful\n- Be concise' },
        ],
      };

      const result = generateFile(metadata);

      // Should have both sections
      expect(result).toContain('// <promptdot>');
      expect(result).toContain('// </promptdot>');
      expect(result).toContain('// <promptdot:generated>');
      expect(result).toContain('// </promptdot:generated>');

      // Metadata section should contain JSON
      expect(result).toContain('"id": "abc"');
      expect(result).toContain('"id": "def"');

      // Code section should have functions
      expect(result).toContain('export function goals(): string');
      expect(result).toContain('export function prompt(): string');
    });

    it('should produce valid TypeScript syntax', () => {
      const metadata: PromptDotMetadata = {
        schemaVersion: 1,
        blocks: [
          { id: 'a', name: 'intro', text: 'Hello' },
          { id: 'b', name: '', text: 'World' },
        ],
      };

      const result = generateFile(metadata);

      // Basic syntax checks - no unclosed braces/parens
      const openBraces = (result.match(/{/g) || []).length;
      const closeBraces = (result.match(/}/g) || []).length;
      expect(openBraces).toBe(closeBraces);

      const openParens = (result.match(/\(/g) || []).length;
      const closeParens = (result.match(/\)/g) || []).length;
      expect(openParens).toBe(closeParens);
    });
  });
});
