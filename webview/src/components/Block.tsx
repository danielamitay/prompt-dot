import { useState, useRef, useEffect } from 'react';
import type { Block as BlockType } from '../types';
import './Block.css';

interface BlockProps {
  block: BlockType;
  index: number;
  totalBlocks: number;
  onUpdate: (block: BlockType) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function Block({
  block,
  index,
  totalBlocks,
  onUpdate,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
}: BlockProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [localText, setLocalText] = useState(block.text);
  const [localName, setLocalName] = useState(block.name);

  // Sync local state when block changes externally
  useEffect(() => {
    setLocalText(block.text);
    setLocalName(block.name);
  }, [block.text, block.name]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [localText]);

  const handleTextChange = (value: string) => {
    setLocalText(value);
    onUpdate({ ...block, text: value });
  };

  const handleNameChange = (value: string) => {
    setLocalName(value);
    onUpdate({ ...block, name: value });
  };

  const generatedSignature = block.name
    ? `export function ${block.name}(): string`
    : '(inlined in prompt())';

  return (
    <div className="block">
      <div className="block-header">
        <div className="block-drag-handle" title="Drag to reorder">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="5" cy="4" r="1.5" />
            <circle cx="11" cy="4" r="1.5" />
            <circle cx="5" cy="8" r="1.5" />
            <circle cx="11" cy="8" r="1.5" />
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="11" cy="12" r="1.5" />
          </svg>
        </div>

        <input
          type="text"
          className="block-name-input"
          placeholder="Function name (optional)"
          value={localName}
          onChange={(e) => handleNameChange(e.target.value)}
        />

        <div className="block-actions">
          <button
            className="block-action-btn"
            onClick={onMoveUp}
            disabled={index === 0}
            title="Move up"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 4l4 4H9v4H7V8H4l4-4z" />
            </svg>
          </button>
          <button
            className="block-action-btn"
            onClick={onMoveDown}
            disabled={index === totalBlocks - 1}
            title="Move down"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 12l-4-4h3V4h2v4h3l-4 4z" />
            </svg>
          </button>
          <button
            className="block-action-btn"
            onClick={onDuplicate}
            title="Duplicate"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 4v10h10V4H4zm9 9H5V5h8v8zM2 2v10h1V3h9V2H2z" />
            </svg>
          </button>
          <button
            className="block-action-btn block-action-btn-delete"
            onClick={onDelete}
            title="Delete"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M10 3h3v1h-1v9c0 .6-.4 1-1 1H5c-.6 0-1-.4-1-1V4H3V3h3V2h4v1zM5 4v9h6V4H5zm2 2h1v5H7V6zm2 0h1v5H9V6z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="block-body">
        <textarea
          ref={textareaRef}
          className="block-text-editor"
          value={localText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Enter prompt text..."
          rows={3}
        />
      </div>

      <div className="block-footer">
        <code className="block-signature">{generatedSignature}</code>
      </div>
    </div>
  );
}
