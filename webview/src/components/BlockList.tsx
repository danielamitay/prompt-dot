import { Block as BlockComponent } from './Block';
import type { Block, PromptDotMetadata } from '../types';
import './BlockList.css';

interface BlockListProps {
  metadata: PromptDotMetadata;
  onUpdate: (metadata: PromptDotMetadata) => void;
}

export function BlockList({ metadata, onUpdate }: BlockListProps) {
  const { blocks } = metadata;

  const updateBlock = (index: number, updatedBlock: Block) => {
    const newBlocks = [...blocks];
    newBlocks[index] = updatedBlock;
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const deleteBlock = (index: number) => {
    const newBlocks = blocks.filter((_, i) => i !== index);
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const duplicateBlock = (index: number) => {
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

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= blocks.length) return;

    const newBlocks = [...blocks];
    [newBlocks[index], newBlocks[newIndex]] = [newBlocks[newIndex], newBlocks[index]];
    onUpdate({ ...metadata, blocks: newBlocks });
  };

  const addBlock = () => {
    const newBlock: Block = {
      id: crypto.randomUUID(),
      name: '',
      text: '',
    };
    onUpdate({ ...metadata, blocks: [...blocks, newBlock] });
  };

  if (blocks.length === 0) {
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
      {blocks.map((block, index) => (
        <BlockComponent
          key={block.id}
          block={block}
          index={index}
          totalBlocks={blocks.length}
          onUpdate={(updatedBlock) => updateBlock(index, updatedBlock)}
          onDelete={() => deleteBlock(index)}
          onDuplicate={() => duplicateBlock(index)}
          onMoveUp={() => moveBlock(index, 'up')}
          onMoveDown={() => moveBlock(index, 'down')}
        />
      ))}
      <button className="add-block-btn" onClick={addBlock}>
        + Add Block
      </button>
    </div>
  );
}
