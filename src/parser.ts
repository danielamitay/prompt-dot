import { ParseResult, PromptDotMetadata } from './types';

const METADATA_START = '// <promptdot>';
const METADATA_END = '// </promptdot>';
const GENERATED_START = '// <promptdot:generated>';
const GENERATED_END = '// </promptdot:generated>';

/**
 * Creates default metadata for empty/new files.
 */
export function createDefaultMetadata(): PromptDotMetadata {
  return {
    schemaVersion: 1,
    blocks: [],
  };
}

/**
 * Parses a .prompt.ts file and extracts the PromptDot metadata.
 * Returns default metadata if the file is empty or markers are not found.
 */
export function parse(content: string): ParseResult {
  const lines = content.split('\n');

  let metadataStartLine = -1;
  let metadataEndLine = -1;
  let generatedStartLine = -1;
  let generatedEndLine = -1;

  // Find all markers
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === METADATA_START) {
      metadataStartLine = i;
    } else if (line === METADATA_END) {
      metadataEndLine = i;
    } else if (line === GENERATED_START) {
      generatedStartLine = i;
    } else if (line === GENERATED_END) {
      generatedEndLine = i;
    }
  }

  // If no metadata section found, return default
  if (metadataStartLine === -1 || metadataEndLine === -1) {
    return {
      metadata: createDefaultMetadata(),
      metadataStartLine: -1,
      metadataEndLine: -1,
      generatedStartLine,
      generatedEndLine,
    };
  }

  // Extract JSON from between the markers
  const jsonLines: string[] = [];
  for (let i = metadataStartLine + 1; i < metadataEndLine; i++) {
    const line = lines[i];
    // Remove leading "// " from each line
    if (line.startsWith('// ')) {
      jsonLines.push(line.slice(3));
    } else if (line.startsWith('//')) {
      // Handle lines that are just "//" (empty content)
      jsonLines.push(line.slice(2));
    } else {
      // Shouldn't happen in valid files, but handle gracefully
      jsonLines.push(line);
    }
  }

  const jsonString = jsonLines.join('\n');

  try {
    const metadata = JSON.parse(jsonString) as PromptDotMetadata;
    return {
      metadata,
      metadataStartLine,
      metadataEndLine,
      generatedStartLine,
      generatedEndLine,
    };
  } catch {
    // Malformed JSON, return default metadata
    return {
      metadata: createDefaultMetadata(),
      metadataStartLine,
      metadataEndLine,
      generatedStartLine,
      generatedEndLine,
    };
  }
}
