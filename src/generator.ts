import { Block, PromptDotMetadata } from './types';

/**
 * Escapes special characters for use in a template literal.
 */
function escapeForTemplateLiteral(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');
}

/**
 * Generates the metadata section (JSON in comments).
 */
export function generateMetadataSection(metadata: PromptDotMetadata): string {
  const json = JSON.stringify(metadata, null, 2);
  const lines = json.split('\n');
  const commentedLines = lines.map((line) => `// ${line}`);
  return ['// <promptdot>', ...commentedLines, '// </promptdot>'].join('\n');
}

/**
 * Generates a single named block function.
 */
function generateNamedBlockFunction(block: Block): string {
  const escapedText = escapeForTemplateLiteral(block.text);
  return `export function ${block.name}(): string {
  return \`${escapedText}\`;
}`;
}

/**
 * Generates the prompt() function that combines all blocks.
 */
function generatePromptFunction(blocks: Block[]): string {
  if (blocks.length === 0) {
    return `export function prompt(): string {
  return "";
}`;
  }

  const parts: string[] = [];

  for (const block of blocks) {
    if (block.name) {
      // Named blocks are called as functions
      parts.push(`${block.name}()`);
    } else {
      // Unnamed blocks are inlined
      const escapedText = escapeForTemplateLiteral(block.text);
      parts.push(`\`${escapedText}\``);
    }
  }

  const partsArray = parts.map((p) => `    ${p}`).join(',\n');

  return `export function prompt(): string {
  return [
${partsArray}
  ].join("\\n\\n");
}`;
}

/**
 * Generates the TypeScript code section from metadata.
 */
export function generateCodeSection(metadata: PromptDotMetadata): string {
  const lines: string[] = [];

  // First, generate named block functions
  const namedBlocks = metadata.blocks.filter((b) => b.name);
  for (const block of namedBlocks) {
    lines.push(generateNamedBlockFunction(block));
    lines.push('');
  }

  // Then, generate the prompt() function
  lines.push(generatePromptFunction(metadata.blocks));

  return ['// <promptdot:generated>', ...lines, '// </promptdot:generated>'].join('\n');
}

/**
 * Generates a complete .prompt.ts file from metadata.
 */
export function generateFile(metadata: PromptDotMetadata): string {
  const metadataSection = generateMetadataSection(metadata);
  const codeSection = generateCodeSection(metadata);
  return `${metadataSection}\n\n${codeSection}\n`;
}
