import { ToolCategory } from '../../models/ToolCategory';
import type { ToolCategoryFilter } from '../../hooks/useSearch';

interface CategoryFilterProps {
  value: ToolCategoryFilter;
  counts: Record<ToolCategory, number>;
  onChange: (value: ToolCategoryFilter) => void;
}

const options: Array<{ value: ToolCategoryFilter; label: string }> = [
  { value: 'All', label: 'All' },
  { value: ToolCategory.Skills, label: 'AI Skills' },
  { value: ToolCategory.BuildTools, label: 'Build Tools' },
  { value: ToolCategory.Utilities, label: 'Utilities' },
];

export function CategoryFilter({ value, counts, onChange }: CategoryFilterProps) {
  return (
    <nav className="category-filter" aria-label="Tool category">
      {options.map((option) => {
        const count = option.value === 'All' ? Object.values(counts).reduce((sum, item) => sum + item, 0) : counts[option.value];
        return (
          <button
            key={option.value}
            type="button"
            className={value === option.value ? 'category-filter__button category-filter__button--active' : 'category-filter__button'}
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
          >
            <span>{option.label}</span>
            <span className="category-filter__count">{count}</span>
          </button>
        );
      })}
    </nav>
  );
}
