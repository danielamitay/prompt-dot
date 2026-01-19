import { useState, useRef, useLayoutEffect, useCallback } from 'react';
import { Block as BlockComponent } from './Block';
import type { Block, PromptDotMetadata } from '../types';
import './BlockList.css';

interface BlockListProps {
  metadata: PromptDotMetadata;
  onUpdate: (metadata: PromptDotMetadata) => void;
}

interface BlockPosition {
  top: number;
  height: number;
}

export function BlockList({ metadata, onUpdate }: BlockListProps) {
  const { blocks } = metadata;
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [displayBlocks, setDisplayBlocks] = useState<Block[]>(blocks);
  const [newBlockIds, setNewBlockIds] = useState<Set<string>>(new Set());
  const draggedIdRef = useRef<string | null>(null);
  const blockRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const positionsRef = useRef<Map<string, BlockPosition>>(new Map());
  const animatingRef = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync display blocks when not dragging
  if (!draggedId && displayBlocks !== blocks) {
    setDisplayBlocks(blocks);
  }

  // FLIP animation for drag reordering
  useLayoutEffect(() => {
    if (!draggedId) return;

    blockRefs.current.forEach((el, id) => {
      if (id === draggedId) return;

      const prevPos = positionsRef.current.get(id);
      if (!prevPos) return;

      const currentRect = el.getBoundingClientRect();
      const deltaY = prevPos.top - currentRect.top;

      if (Math.abs(deltaY) > 1) {
        // Mark this block as animating
        animatingRef.current.add(id);

        el.style.transform = `translateY(${deltaY}px)`;
        el.style.transition = 'none';

        requestAnimationFrame(() => {
          el.style.transition = 'transform 0.15s ease-out';
          el.style.transform = 'translateY(0)';

          // Clear animating flag after transition completes
          const handleTransitionEnd = () => {
            animatingRef.current.delete(id);
            el.removeEventListener('transitionend', handleTransitionEnd);
          };
          el.addEventListener('transitionend', handleTransitionEnd);
        });
      }
    });
  }, [displayBlocks, draggedId]);

  const capturePositions = useCallback(() => {
    blockRefs.current.forEach((el, id) => {
      const rect = el.getBoundingClientRect();
      positionsRef.current.set(id, { top: rect.top, height: rect.height });
    });
  }, []);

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
    const newId = crypto.randomUUID();
    const newBlock: Block = {
      ...blockToDuplicate,
      id: newId,
      name: blockToDuplicate.name ? `${blockToDuplicate.name}Copy` : '',
    };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    setNewBlockIds((prev) => new Set(prev).add(newId));
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const handleDragStart = (id: string) => {
    capturePositions();
    setDraggedId(id);
    draggedIdRef.current = id;
    setDisplayBlocks([...blocks]);
  };

  const handleContainerDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();

    const currentDraggedId = draggedIdRef.current;
    if (!currentDraggedId) return;

    const mouseY = e.clientY;

    // Find which block the cursor is over
    let hoveredBlockId: string | null = null;

    blockRefs.current.forEach((el, id) => {
      if (id === currentDraggedId) return;
      // Skip blocks that are currently animating
      if (animatingRef.current.has(id)) return;

      const rect = el.getBoundingClientRect();
      if (mouseY >= rect.top && mouseY <= rect.bottom) {
        hoveredBlockId = id;
      }
    });

    if (!hoveredBlockId) return;

    setDisplayBlocks((prev) => {
      const draggedIndex = prev.findIndex((b) => b.id === currentDraggedId);
      const hoveredIndex = prev.findIndex((b) => b.id === hoveredBlockId);

      if (draggedIndex === -1 || hoveredIndex === -1) return prev;
      if (draggedIndex === hoveredIndex) return prev;

      // Swap based on drag direction - move to hovered position
      capturePositions();

      const newBlocks = [...prev];
      const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
      newBlocks.splice(hoveredIndex, 0, draggedBlock);
      return newBlocks;
    });
  }, [capturePositions]);

  const handleDragEnd = () => {
    if (draggedId) {
      onUpdate({ ...metadata, blocks: displayBlocks });
    }
    setDraggedId(null);
    draggedIdRef.current = null;
    animatingRef.current.clear();
  };

  const addBlock = () => {
    const newId = crypto.randomUUID();
    const newBlock: Block = {
      id: newId,
      name: '',
      text: '',
    };
    setNewBlockIds((prev) => new Set(prev).add(newId));
    onUpdate({ ...metadata, blocks: [...blocks, newBlock] });
  };

  const clearNewFlag = (id: string) => {
    setNewBlockIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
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
    <div
      className="block-list"
      ref={containerRef}
      onDragOver={handleContainerDragOver}
    >
      {blocksToRender.map((block) => {
        const isNew = newBlockIds.has(block.id);
        if (isNew) {
          setTimeout(() => clearNewFlag(block.id), 0);
        }
        return (
          <div
            key={block.id}
            ref={(el) => {
              if (el) blockRefs.current.set(block.id, el);
              else blockRefs.current.delete(block.id);
            }}
          >
            <BlockComponent
              block={block}
              onUpdate={(updatedBlock) => updateBlock(block.id, updatedBlock)}
              onDelete={() => deleteBlock(block.id)}
              onDuplicate={() => duplicateBlock(block.id)}
              onDragStart={() => handleDragStart(block.id)}
              onDragEnd={handleDragEnd}
              isDragging={draggedId === block.id}
              isNew={isNew}
            />
          </div>
        );
      })}
      <button className="add-block-btn" onClick={addBlock}>
        + Add Block
      </button>
    </div>
  );
}
