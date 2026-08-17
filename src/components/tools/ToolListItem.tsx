import type { Tool } from '../../models/Tool';

interface ToolListItemProps {
  tool: Tool;
  selected: boolean;
  onSelect: (tool: Tool) => void;
}

export function ToolListItem({ tool, selected, onSelect }: ToolListItemProps) {
  return (
    <li>
      <button
        type="button"
        className={selected ? 'tool-list-item tool-list-item--selected' : 'tool-list-item'}
        onClick={() => onSelect(tool)}
        aria-pressed={selected}
        title={tool.path}
      >
        {tool.name}
      </button>
    </li>
  );
}
