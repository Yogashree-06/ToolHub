import type { Tool } from '../../models/Tool';
import { ToolCategory } from '../../models/ToolCategory';
import { CategorySection } from './CategorySection';

interface ToolSidebarProps {
  toolsByCategory: Record<ToolCategory, Tool[]>;
  totalToolsByCategory: Record<ToolCategory, number>;
  selectedToolId: string | null;
  onSelect: (tool: Tool) => void;
}

export function ToolSidebar({ toolsByCategory, totalToolsByCategory, selectedToolId, onSelect }: ToolSidebarProps) {
  return (
    <aside className="tool-hub__sidebar" aria-label="Discovered tools">
      <CategorySection
        title="AI Skills"
        tools={toolsByCategory[ToolCategory.Skills]}
        totalCount={totalToolsByCategory[ToolCategory.Skills]}
        selectedToolId={selectedToolId}
        onSelect={onSelect}
      />
      <CategorySection
        title="Build Tools"
        tools={toolsByCategory[ToolCategory.BuildTools]}
        totalCount={totalToolsByCategory[ToolCategory.BuildTools]}
        selectedToolId={selectedToolId}
        onSelect={onSelect}
      />
      <CategorySection
        title="Utilities"
        tools={toolsByCategory[ToolCategory.Utilities]}
        totalCount={totalToolsByCategory[ToolCategory.Utilities]}
        selectedToolId={selectedToolId}
        onSelect={onSelect}
      />
    </aside>
  );
}
