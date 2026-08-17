import type { Tool } from '../../models/Tool';
import { ToolListItem } from './ToolListItem';

interface ToolListProps {
  tools: Tool[];
  selectedToolId: string | null;
  onSelect: (tool: Tool) => void;
}

export function ToolList({ tools, selectedToolId, onSelect }: ToolListProps) {
  return (
    <ul className="tool-list">
      {tools.map((tool) => (
        <ToolListItem
          key={tool.id}
          tool={tool}
          selected={tool.id === selectedToolId}
          onSelect={onSelect}
        />
      ))}
    </ul>
  );
}
