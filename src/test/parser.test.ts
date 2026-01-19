import { describe, it, expect } from 'vitest';
import { parse, createDefaultMetadata } from '../parser';

describe('parser', () => {
  describe('createDefaultMetadata', () => {
    it('should return default metadata structure', () => {
      const metadata = createDefaultMetadata();
      expect(metadata).toEqual({
        schemaVersion: 1,
        blocks: [],
      });
    });
  });

  describe('parse', () => {
    it('should return default metadata for empty content', () => {
      const result = parse('');
      expect(result.metadata).toEqual(createDefaultMetadata());
      expect(result.metadataStartLine).toBe(-1);
      expect(result.metadataEndLine).toBe(-1);
    });

    it('should return default metadata when markers are missing', () => {
      const content = `
export function prompt(): string {
  return "hello";
}
`;
      const result = parse(content);
      expect(result.metadata).toEqual(createDefaultMetadata());
      expect(result.metadataStartLine).toBe(-1);
    });

    it('should parse valid metadata', () => {
      const content = `// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "abc123",
//       "name": "greeting",
//       "text": "Hello world"
//     }
//   ]
// }
// </promptdot>

// <promptdot:generated>
export function greeting(): string {
  return \`Hello world\`;
}
// </promptdot:generated>`;

      const result = parse(content);

      expect(result.metadata.schemaVersion).toBe(1);
      expect(result.metadata.blocks).toHaveLength(1);
      expect(result.metadata.blocks[0]).toEqual({
        id: 'abc123',
        name: 'greeting',
        text: 'Hello world',
      });
      expect(result.metadataStartLine).toBe(0);
      expect(result.metadataEndLine).toBe(11);
      expect(result.generatedStartLine).toBe(13);
      expect(result.generatedEndLine).toBe(17);
    });

    it('should parse metadata with multiple blocks', () => {
      const content = `// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": [
//     {
//       "id": "abc123",
//       "name": "",
//       "text": "You are a helpful assistant."
//     },
//     {
//       "id": "def456",
//       "name": "goals",
//       "text": "Your goals:\\n- Be helpful\\n- Be concise"
//     }
//   ]
// }
// </promptdot>`;

      const result = parse(content);

      expect(result.metadata.blocks).toHaveLength(2);
      expect(result.metadata.blocks[0].name).toBe('');
      expect(result.metadata.blocks[1].name).toBe('goals');
      expect(result.metadata.blocks[1].text).toBe('Your goals:\n- Be helpful\n- Be concise');
    });

    it('should handle malformed JSON gracefully', () => {
      const content = `// <promptdot>
// { invalid json
// </promptdot>`;

      const result = parse(content);
      expect(result.metadata).toEqual(createDefaultMetadata());
      // Markers were found even if JSON was invalid
      expect(result.metadataStartLine).toBe(0);
      expect(result.metadataEndLine).toBe(2);
    });

    it('should preserve content outside markers', () => {
      const content = `import { something } from "./utils";

// <promptdot>
// {
//   "schemaVersion": 1,
//   "blocks": []
// }
// </promptdot>

// <promptdot:generated>
export function prompt(): string {
  return "";
}
// </promptdot:generated>

// Custom code here`;

      const result = parse(content);

      expect(result.metadataStartLine).toBe(2);
      expect(result.metadataEndLine).toBe(7);
      expect(result.generatedStartLine).toBe(9);
      expect(result.generatedEndLine).toBe(13);
    });
  });
});
