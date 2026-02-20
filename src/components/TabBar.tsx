import React from 'react';
import { useApp, GAME_CONFIG_TAB_ID } from '../context/ProjectContext';

export { GAME_CONFIG_TAB_ID };

export function TabBar() {
  const { appState, appDispatch } = useApp();
  const hasProject = !!appState.gameConfigPath;

  const handleClose = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabId === GAME_CONFIG_TAB_ID) return;
    const tab = appState.tabs.find((t) => t.id === tabId);
    if (tab) {
      const ps = tab.projectState;
      const hasUnsaved = ps.project.items.length > 0 || Object.keys(ps.drafts).length > 0;
      if (hasUnsaved) {
        const confirmed = confirm(`Close "${tab.label}"? Unsaved changes will be lost.`);
        if (!confirmed) return;
      }
    }
    appDispatch({ type: 'CLOSE_TAB', tabId });
  };

  return (
    <div className="tab-bar">
      {/* Pinned Game Config tab */}
      <div
        className={`tab tab-pinned ${appState.activeTabId === GAME_CONFIG_TAB_ID ? 'tab-active' : ''}`}
        onClick={() => appDispatch({ type: 'SET_ACTIVE_TAB', tabId: GAME_CONFIG_TAB_ID })}
      >
        <span className="tab-label">⚙ Game Config</span>
      </div>
      {hasProject && appState.tabs.map((tab) => (
        <div
          key={tab.id}
          className={`tab ${tab.id === appState.activeTabId ? 'tab-active' : ''}`}
          onClick={() => appDispatch({ type: 'SET_ACTIVE_TAB', tabId: tab.id })}
        >
          <span className="tab-label">{tab.label}</span>
          <button
            className="tab-close"
            onClick={(e) => handleClose(tab.id, e)}
            title="Close tab"
          >
            ×
          </button>
        </div>
      ))}
      {hasProject && (
        <button
          className="tab-add"
          onClick={() => appDispatch({ type: 'ADD_TAB' })}
          title="New sprite map tab"
        >
          +
        </button>
      )}
    </div>
  );
}
