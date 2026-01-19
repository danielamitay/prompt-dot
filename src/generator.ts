import { Block, BlockInput, PromptDotMetadata } from './types';

/**
 * Escapes special characters for use in a template literal.
 * Does NOT escape {{var}} patterns - those are handled separately.
 */
function escapeForTemplateLiteral(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$/g, '\\$');
}

/**
 * Converts {{varName}} interpolation to ${varName} for template literals.
 * Must be called AFTER escapeForTemplateLiteral.
 * @param prefix Optional prefix for the variable (e.g., "inputs." for inlined blocks)
 */
function convertInterpolation(text: string, prefix: string = ''): string {
  return text.replace(/\{\{(\w+)\}\}/g, `\${${prefix}$1}`);
}

/**
 * Capitalizes the first letter of a string.
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Generates a TypeScript type for block inputs.
 */
function generateInputType(blockName: string, inputs: BlockInput[]): string {
  const typeName = `${capitalize(blockName)}Inputs`;
  const properties = inputs.map((input) => {
    const optional = input.optional ? '?' : '';
    return `  ${input.name}${optional}: ${input.type};`;
  });
  return `export type ${typeName} = {
${properties.join('\n')}
};`;
}

/**
 * Collects all unique inputs across all blocks.
 * If the same input name appears with different types, uses 'string' as fallback.
 */
function collectPromptInputs(blocks: Block[]): BlockInput[] {
  const inputMap = new Map<string, BlockInput>();

  for (const block of blocks) {
    if (!block.inputs) continue;
    for (const input of block.inputs) {
      const existing = inputMap.get(input.name);
      if (existing) {
        // If types differ, prefer 'string' as safe fallback
        if (existing.type !== input.type) {
          inputMap.set(input.name, { ...existing, type: 'string' });
        }
        // If one is optional and another is not, make it required
        if (!input.optional && existing.optional) {
          inputMap.set(input.name, { ...existing, optional: false });
        }
      } else {
        inputMap.set(input.name, { ...input });
      }
    }
  }

  return Array.from(inputMap.values());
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
  const interpolatedText = convertInterpolation(escapedText);

  const hasInputs = block.inputs && block.inputs.length > 0;

  if (hasInputs) {
    const typeName = `${capitalize(block.name)}Inputs`;
    const inputNames = block.inputs!.map((i) => i.name).join(', ');
    return `export function ${block.name}({ ${inputNames} }: ${typeName}): string {
  return \`${interpolatedText}\`;
}`;
  }

  return `export function ${block.name}(): string {
  return \`${interpolatedText}\`;
}`;
}

/**
 * Generates the prompt() function that combines all blocks.
 */
function generatePromptFunction(blocks: Block[]): string {
  const allInputs = collectPromptInputs(blocks);
  const hasInputs = allInputs.length > 0;

  if (blocks.length === 0) {
    if (hasInputs) {
      return `export function prompt(inputs: PromptInputs): string {
  return "";
}`;
    }
    return `export function prompt(): string {
  return "";
}`;
  }

  const parts: string[] = [];

  for (const block of blocks) {
    if (block.name) {
      // Named blocks are called as functions
      const blockHasInputs = block.inputs && block.inputs.length > 0;
      if (blockHasInputs) {
        const inputArgs = block.inputs!.map((i) => `${i.name}: inputs.${i.name}`).join(', ');
        parts.push(`${block.name}({ ${inputArgs} })`);
      } else {
        parts.push(`${block.name}()`);
      }
    } else {
      // Unnamed blocks are inlined (with interpolation support)
      const escapedText = escapeForTemplateLiteral(block.text);
      // Use "inputs." prefix since inlined blocks reference the prompt() parameter directly
      const interpolatedText = convertInterpolation(escapedText, hasInputs ? 'inputs.' : '');
      parts.push(`\`${interpolatedText}\``);
    }
  }

  const partsArray = parts.map((p) => `    ${p}`).join(',\n');

  if (hasInputs) {
    return `export function prompt(inputs: PromptInputs): string {
  return [
${partsArray}
  ].join("\\n\\n");
}`;
  }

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

  // First, generate input types for named blocks with inputs
  const namedBlocks = metadata.blocks.filter((b) => b.name);
  for (const block of namedBlocks) {
    if (block.inputs && block.inputs.length > 0) {
      lines.push(generateInputType(block.name, block.inputs));
      lines.push('');
    }
  }

  // Generate PromptInputs type if there are any inputs
  const allInputs = collectPromptInputs(metadata.blocks);
  if (allInputs.length > 0) {
    lines.push(generateInputType('prompt', allInputs));
    lines.push('');
  }

  // Then, generate named block functions
  for (const block of namedBlocks) {
    lines.push(generateNamedBlockFunction(block));
    lines.push('');
  }

  // Finally, generate the prompt() function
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
