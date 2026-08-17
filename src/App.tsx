import { useMemo, useState } from 'react';
import { MainLayout } from './components/layout/MainLayout';
import { Header } from './components/layout/Header';
import { FolderSelector } from './components/scanner/FolderSelector';
import { ScanProgressView } from './components/scanner/ScanProgress';
import { ScanSummary } from './components/scanner/ScanSummary';
import { ToolSidebar } from './components/tools/ToolSidebar';
import { SearchBox } from './components/search/SearchBox';
import { CategoryFilter } from './components/search/CategoryFilter';
import { ToolDetails } from './components/tools/ToolDetails';
import { EmptyState } from './components/common/EmptyState';
import { ErrorBanner } from './components/common/ErrorBanner';
import { useScannerWorker } from './hooks/useScannerWorker';
import { useSearch, type ToolCategoryFilter } from './hooks/useSearch';
import { ToolCategory } from './models/ToolCategory';
import type { Tool } from './models/Tool';
import './styles/app.css';

function App() {
  const [rootHandle, setRootHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ToolCategoryFilter>('All');
  const { status, progress, result, error, warning, scan, cancel, reset } = useScannerWorker();

  function handleSelected(handle: FileSystemDirectoryHandle) {
    setRootHandle(handle);
    setSelectedToolId(null);
    scan(handle);
  }

  function handleRefresh() {
    if (!rootHandle || status === 'scanning') {
      return;
    }
    scan(rootHandle);
  }

  function handleChangeCodebase() {
    setRootHandle(null);
    setSelectedToolId(null);
    setSearchQuery('');
    setCategoryFilter('All');
    reset();
  }

  const allTools = useMemo(() => result?.tools ?? [], [result]);
  const toolsByCategory = useMemo(() => {
    return {
      [ToolCategory.Skills]: allTools.filter((tool) => tool.category === ToolCategory.Skills),
      [ToolCategory.BuildTools]: allTools.filter((tool) => tool.category === ToolCategory.BuildTools),
      [ToolCategory.Utilities]: allTools.filter((tool) => tool.category === ToolCategory.Utilities),
    };
  }, [allTools]);

  const filteredTools = useSearch(allTools, searchQuery, categoryFilter);
  const hasActiveFilter = Boolean(searchQuery.trim()) || categoryFilter !== 'All';

  // Deleted/renamed tools naturally fall out of selection on the next render, no effect needed.
  const selectedTool: Tool | null = result?.tools.find((tool) => tool.id === selectedToolId) ?? null;

  return (
    <MainLayout
      header={
        <Header
          codebaseName={rootHandle?.name ?? null}
          isScanning={status === 'scanning'}
          onRefresh={handleRefresh}
          onChangeCodebase={handleChangeCodebase}
        />
      }
    >
      {!rootHandle && (
        <section className="welcome">
          <h1>Tool Hub</h1>
          <p>Discover tools from your local codebase.</p>
          <p className="welcome__privacy">Your codebase is processed locally in your browser.</p>
          <ul className="welcome__categories">
            <li>AI Skills</li>
            <li>Build Tools</li>
            <li>Utilities</li>
          </ul>
          <FolderSelector onSelected={handleSelected} />
        </section>
      )}

      {rootHandle && status === 'scanning' && warning && <ErrorBanner message={warning} />}

      {rootHandle && status === 'scanning' && <ScanProgressView progress={progress} onCancel={cancel} />}

      {rootHandle && status === 'error' && (
        <EmptyState title="Scan failed" message={error ?? 'Unknown error.'} />
      )}

      {rootHandle && status === 'cancelled' && (
        <EmptyState title="Scan cancelled" message="The scan was stopped. Refresh to scan this codebase again." />
      )}

      {rootHandle && status === 'done' && result && (
        <>
          {warning && <ErrorBanner message={warning} />}
          {result.errors.length > 0 && (
            <ErrorBanner message={`Some directories could not be accessed and were skipped (${result.errors.length}).`} />
          )}
          <div className="tool-hub__toolbar">
            <SearchBox value={searchQuery} onChange={setSearchQuery} />
            <CategoryFilter value={categoryFilter} counts={{
              [ToolCategory.Skills]: toolsByCategory[ToolCategory.Skills].length,
              [ToolCategory.BuildTools]: toolsByCategory[ToolCategory.BuildTools].length,
              [ToolCategory.Utilities]: toolsByCategory[ToolCategory.Utilities].length,
            }} onChange={setCategoryFilter} />
          </div>
          {allTools.length === 0 ? (
            <EmptyState
              title="No tools found"
              message="Tool Hub could not find any Skills, Build Tools or Utilities in this codebase."
            />
          ) : filteredTools.all.length === 0 ? (
            <div className="no-results" role="status">
              <h2>No matching tools found</h2>
              <p>Try another search term or category.</p>
              {hasActiveFilter && (
                <button type="button" className="app-header__button" onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                }}>
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div className="tool-hub">
              <ToolSidebar
                toolsByCategory={filteredTools}
                totalToolsByCategory={{
                  [ToolCategory.Skills]: toolsByCategory[ToolCategory.Skills].length,
                  [ToolCategory.BuildTools]: toolsByCategory[ToolCategory.BuildTools].length,
                  [ToolCategory.Utilities]: toolsByCategory[ToolCategory.Utilities].length,
                }}
                selectedToolId={selectedToolId}
                onSelect={(tool) => setSelectedToolId(tool.id)}
              />
              <div className="tool-hub__details">
                <ToolDetails tool={selectedTool} />
              </div>
            </div>
          )}
          <div className="tool-hub__summary">
            <ScanSummary result={result} />
          </div>
        </>
      )}
    </MainLayout>
  );
}

export default App;
