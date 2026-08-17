interface HeaderProps {
  codebaseName: string | null;
  isScanning: boolean;
  onRefresh: () => void;
  onChangeCodebase: () => void;
}

export function Header({ codebaseName, isScanning, onRefresh, onChangeCodebase }: HeaderProps) {
  return (
    <header className="app-header">
      <span className="app-header__title">Tool Hub</span>
      <div className="app-header__actions">
        {codebaseName && <span className="app-header__codebase">{codebaseName}</span>}
        <button
          type="button"
          className="app-header__button"
          onClick={onRefresh}
          disabled={!codebaseName || isScanning}
          title={codebaseName ? 'Rescan the current codebase' : 'Select a codebase first'}
        >
          {isScanning ? 'Scanning...' : 'Refresh'}
        </button>
        {codebaseName && (
          <button
            type="button"
            className="app-header__button"
            onClick={onChangeCodebase}
          >
            Change Codebase
          </button>
        )}
      </div>
    </header>
  );
}
