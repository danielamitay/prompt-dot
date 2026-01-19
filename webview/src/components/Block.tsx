import { useState, useRef, useEffect } from 'react';
import type { Block as BlockType, BlockInput } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { BlockInputRow } from './BlockInputRow';
import { isValidIdentifier } from '../validation';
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
  const [localInputs, setLocalInputs] = useState<BlockInput[]>(block.inputs || []);
  const [canDrag, setCanDrag] = useState(false);
  const [showNewAnimation, setShowNewAnimation] = useState(isNew);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [inputsExpanded, setInputsExpanded] = useState((block.inputs?.length || 0) > 0);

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
    setLocalInputs(block.inputs || []);
  }, [block.text, block.name, block.inputs]);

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

  const handleAddInput = () => {
    const newInput: BlockInput = { name: '', type: 'string' };
    const newInputs = [...localInputs, newInput];
    setLocalInputs(newInputs);
    onUpdate({ ...block, inputs: newInputs });
    setInputsExpanded(true);
  };

  const handleUpdateInput = (index: number, input: BlockInput) => {
    const newInputs = [...localInputs];
    newInputs[index] = input;
    setLocalInputs(newInputs);
    onUpdate({ ...block, inputs: newInputs });
  };

  const handleDeleteInput = (index: number) => {
    const newInputs = localInputs.filter((_, i) => i !== index);
    setLocalInputs(newInputs);
    onUpdate({ ...block, inputs: newInputs.length > 0 ? newInputs : undefined });
  };

  const getInputError = (input: BlockInput, index: number): string | undefined => {
    if (!input.name) return undefined;
    if (!isValidIdentifier(input.name)) {
      return 'Invalid identifier';
    }
    const duplicate = localInputs.findIndex(
      (other, i) => i !== index && other.name === input.name
    );
    if (duplicate !== -1) {
      return 'Duplicate name';
    }
    return undefined;
  };

  const getNameError = (): string | undefined => {
    if (!localName) return undefined;
    if (!isValidIdentifier(localName)) {
      return 'Invalid function name';
    }
    return undefined;
  };

  const nameError = getNameError();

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

        <div className="block-name-wrapper">
          <input
            type="text"
            className={`block-name-input${nameError ? ' block-name-input-error' : ''}`}
            placeholder="Function name (optional)"
            value={localName}
            onChange={(e) => handleNameChange(e.target.value)}
          />
          {nameError && <div className="block-name-error">{nameError}</div>}
        </div>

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

      <div className="block-inputs-section">
        <div className="block-inputs-header">
          <button
            className="block-inputs-toggle"
            onClick={() => setInputsExpanded(!inputsExpanded)}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="currentColor"
              style={{ transform: inputsExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
            >
              <path d="M6 4l4 4-4 4V4z" />
            </svg>
            <span>INPUTS</span>
            {localInputs.length > 0 && (
              <span className="block-inputs-count">({localInputs.length})</span>
            )}
          </button>
          <button className="block-inputs-add" onClick={handleAddInput}>
            + Add Input
          </button>
        </div>

        {inputsExpanded && (
          <div className="block-inputs-list">
            {localInputs.map((input, index) => (
              <BlockInputRow
                key={index}
                input={input}
                onUpdate={(updated) => handleUpdateInput(index, updated)}
                onDelete={() => handleDeleteInput(index)}
                error={getInputError(input, index)}
              />
            ))}
            {localInputs.length === 0 && (
              <div className="block-inputs-empty">
                No inputs defined. Click "+ Add Input" to add one.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="block-body">
        <textarea
          ref={textareaRef}
          className="block-text-editor"
          value={localText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Enter prompt text... Use {{varName}} to reference inputs."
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
