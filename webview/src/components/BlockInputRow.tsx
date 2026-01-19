import type { BlockInput } from '../types';
import './BlockInputRow.css';

interface BlockInputRowProps {
  input: BlockInput;
  onUpdate: (input: BlockInput) => void;
  onDelete: () => void;
  error?: string;
}

const INPUT_TYPES = ['string', 'number', 'boolean', 'string[]', 'number[]'];

export function BlockInputRow({ input, onUpdate, onDelete, error }: BlockInputRowProps) {
  return (
    <div className={`block-input-row${error ? ' block-input-row-error' : ''}`}>
      <input
        type="text"
        className="block-input-name"
        placeholder="inputName"
        value={input.name}
        onChange={(e) => onUpdate({ ...input, name: e.target.value })}
      />

      <select
        className="block-input-type"
        value={input.type}
        onChange={(e) => onUpdate({ ...input, type: e.target.value })}
      >
        {INPUT_TYPES.map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </select>

      <label className="block-input-optional">
        <input
          type="checkbox"
          checked={input.optional || false}
          onChange={(e) => onUpdate({ ...input, optional: e.target.checked })}
        />
        <span>optional</span>
      </label>

      <button
        className="block-input-delete"
        onClick={onDelete}
        title="Remove input"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm3.11 9.34l-.7.7L8 8.71l-2.4 2.33-.72-.7L7.3 8l-2.4-2.34.7-.7L8 7.29l2.41-2.33.7.7L8.71 8l2.4 2.34z" />
        </svg>
      </button>

      {error && <div className="block-input-error-text">{error}</div>}
    </div>
  );
}
