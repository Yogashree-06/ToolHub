import type { Tool } from '../../models/Tool';
import { ToolList } from './ToolList';

interface CategorySectionProps {
  title: string;
  tools: Tool[];
  totalCount?: number;
  selectedToolId: string | null;
  onSelect: (tool: Tool) => void;
}

export function CategorySection({ title, tools, totalCount = tools.length, selectedToolId, onSelect }: CategorySectionProps) {
  return (
    <section className="category-section">
      <h2 className="category-section__title">
        {title} <span className="category-section__count">({totalCount})</span>
        {tools.length !== totalCount && <span className="category-section__filtered">{tools.length} shown</span>}
      </h2>
      {tools.length > 0 ? (
        <ToolList tools={tools} selectedToolId={selectedToolId} onSelect={onSelect} />
      ) : (
        <p className="category-section__empty">No tools found.</p>
      )}
    </section>
  );
}
