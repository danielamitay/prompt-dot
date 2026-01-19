import { useState, useRef } from 'react';
import { Block as BlockComponent } from './Block';
import type { Block, PromptDotMetadata } from '../types';
import './BlockList.css';

interface BlockListProps {
  metadata: PromptDotMetadata;
  onUpdate: (metadata: PromptDotMetadata) => void;
}

export function BlockList({ metadata, onUpdate }: BlockListProps) {
  const { blocks } = metadata;
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [displayBlocks, setDisplayBlocks] = useState<Block[]>(blocks);
  const draggedIdRef = useRef<string | null>(null);

  // Sync display blocks when not dragging
  if (!draggedId && displayBlocks !== blocks) {
    setDisplayBlocks(blocks);
  }

  const updateBlock = (id: string, updatedBlock: Block) => {
    const index = blocks.findIndex((b) => b.id === id);
    if (index === -1) return;
    const newBlocks = [...blocks];
    newBlocks[index] = updatedBlock;
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const deleteBlock = (id: string) => {
    const newBlocks = blocks.filter((b) => b.id !== id);
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const duplicateBlock = (id: string) => {
    const index = blocks.findIndex((b) => b.id === id);
    if (index === -1) return;
    const blockToDuplicate = blocks[index];
    const newBlock: Block = {
      ...blockToDuplicate,
      id: crypto.randomUUID(),
      name: blockToDuplicate.name ? `${blockToDuplicate.name}Copy` : '',
    };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const handleDragStart = (id: string) => {
    setDraggedId(id);
    draggedIdRef.current = id;
    setDisplayBlocks([...blocks]);
  };

  const handleDragOver = (targetId: string) => {
    const currentDraggedId = draggedIdRef.current;
    if (!currentDraggedId || currentDraggedId === targetId) return;

    setDisplayBlocks((prev) => {
      const draggedIndex = prev.findIndex((b) => b.id === currentDraggedId);
      const targetIndex = prev.findIndex((b) => b.id === targetId);

      if (draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) {
        return prev;
      }

      const newBlocks = [...prev];
      const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
      newBlocks.splice(targetIndex, 0, draggedBlock);
      return newBlocks;
    });
  };

  const handleDragEnd = () => {
    if (draggedId) {
      onUpdate({ ...metadata, blocks: displayBlocks });
    }
    setDraggedId(null);
    draggedIdRef.current = null;
  };

  const addBlock = () => {
    const newBlock: Block = {
      id: crypto.randomUUID(),
      name: '',
      text: '',
    };
    onUpdate({ ...metadata, blocks: [...blocks, newBlock] });
  };

  const blocksToRender = draggedId ? displayBlocks : blocks;

  if (blocksToRender.length === 0) {
    return (
      <div className="block-list-empty">
        <p>No blocks yet. Add your first prompt block to get started.</p>
        <button className="add-block-btn" onClick={addBlock}>
          + Add Block
        </button>
      </div>
    );
  }

  return (
    <div className="block-list">
      {blocksToRender.map((block) => (
        <BlockComponent
          key={block.id}
          block={block}
          onUpdate={(updatedBlock) => updateBlock(block.id, updatedBlock)}
          onDelete={() => deleteBlock(block.id)}
          onDuplicate={() => duplicateBlock(block.id)}
          onDragStart={() => handleDragStart(block.id)}
          onDragEnd={handleDragEnd}
          onDragOver={() => handleDragOver(block.id)}
          isDragging={draggedId === block.id}
        />
      ))}
      <button className="add-block-btn" onClick={addBlock}>
        + Add Block
      </button>
    </div>
  );
}
