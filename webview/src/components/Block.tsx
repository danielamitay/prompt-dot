import { useState, useRef, useEffect } from 'react';
import type { Block as BlockType } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import './Block.css';

interface BlockProps {
  block: BlockType;
  onUpdate: (block: BlockType) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  isDragging: boolean;
  isNew: boolean;
}

export function Block({
  block,
  onUpdate,
  onDelete,
  onDuplicate,
  onDragStart,
  onDragEnd,
  isDragging,
  isNew,
}: BlockProps) {
  const blockRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [localText, setLocalText] = useState(block.text);
  const [localName, setLocalName] = useState(block.name);
  const [canDrag, setCanDrag] = useState(false);
  const [showNewAnimation, setShowNewAnimation] = useState(isNew);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Clear new animation after it plays
  useEffect(() => {
    if (showNewAnimation) {
      const timer = setTimeout(() => setShowNewAnimation(false), 200);
      return () => clearTimeout(timer);
    }
  }, [showNewAnimation]);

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

  const classNames = ['block'];
  if (isDragging) classNames.push('block-dragging');
  if (showNewAnimation) classNames.push('block-new');

  return (
    <div
      ref={blockRef}
      className={classNames.join(' ')}
      draggable={canDrag}
      onDragStart={(e) => {
        if (blockRef.current) {
          e.dataTransfer.effectAllowed = 'move';
          // Offset so cursor is over the drag handle area
          e.dataTransfer.setDragImage(blockRef.current, 24, 20);
        }
        onDragStart();
      }}
      onDragEnd={() => {
        setCanDrag(false);
        onDragEnd();
      }}
    >
      <div className="block-header">
        <div
          className="block-drag-handle"
          title="Drag to reorder"
          onMouseDown={() => setCanDrag(true)}
          onMouseUp={() => setCanDrag(false)}
          onMouseLeave={() => setCanDrag(false)}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="2" y="4" width="12" height="1.5" rx="0.75" />
            <rect x="2" y="7.25" width="12" height="1.5" rx="0.75" />
            <rect x="2" y="10.5" width="12" height="1.5" rx="0.75" />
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
            onClick={onDuplicate}
            title="Duplicate"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M4 4v10h10V4H4zm9 9H5V5h8v8zM2 2v10h1V3h9V2H2z" />
            </svg>
          </button>
          <button
            className="block-action-btn block-action-btn-delete"
            onClick={() => setShowDeleteConfirm(true)}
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

      {showDeleteConfirm && (
        <ConfirmDialog
          message="Delete this block?"
          description="This action cannot be undone."
          onConfirm={() => {
            setShowDeleteConfirm(false);
            onDelete();
          }}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
