import type { Tool } from '../../models/Tool';
import { CATEGORY_LABELS } from '../../models/ToolCategory';
import { CopyButton } from '../common/CopyButton';
import { ReadmeViewer } from './ReadmeViewer';

interface ToolDetailsProps {
  tool: Tool | null;
}

/** Details panel: name, category, short description and rendered README. */
export function ToolDetails({ tool }: ToolDetailsProps) {
  if (!tool) {
    return (
      <div className="tool-details tool-details--empty">
        <p>Select a tool to see its details.</p>
      </div>
    );
  }

  return (
    <div className="tool-details">
      <div className="tool-details__heading">
        <p className="tool-details__eyebrow">Tool Information</p>
        <h2 className="tool-details__name">{tool.name}</h2>
      </div>
      <p className="tool-details__category">{CATEGORY_LABELS[tool.category]}</p>
      <section className="tool-details__section" aria-labelledby="tool-description-heading">
        <h3 id="tool-description-heading">Description</h3>
        <p className="tool-details__description">{tool.description}</p>
      </section>

      <section className="tool-details__section" aria-labelledby="tool-path-heading">
        <h3 id="tool-path-heading">Path</h3>
        <div className="tool-details__path-display">
          <code className="tool-details__path-value" title={tool.path}>
            {tool.path}
          </code>
          <CopyButton value={tool.path} />
        </div>
      </section>

      {tool.metadataWarnings.length > 0 && (
        <ul className="tool-details__warnings">
          {tool.metadataWarnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <section className="tool-details__readme" aria-labelledby="tool-readme-heading">
        <div className="tool-details__readme-header">
          <h3 id="tool-readme-heading">README</h3>
          {tool.readmeSource === 'predefined' && (
            <span className="tool-details__badge">Built-in documentation</span>
          )}
          {tool.readmeSource === 'existing' && <span className="tool-details__badge">Existing README</span>}
          {tool.readmeSource === 'generated' && (
            <span className="tool-details__badge">Generated from skill.md</span>
          )}
          {tool.readmeSource === 'none' && <span className="tool-details__badge">Documentation not available</span>}
        </div>
        <div className="tool-details__readme-scroll">
          <ReadmeViewer content={tool.readme} />
        </div>
      </section>
    </div>
  );
}
