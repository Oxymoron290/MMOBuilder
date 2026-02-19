import React from 'react';
import { AppProvider, useApp, TabProjectProvider } from './context/ProjectContext';
import { Toolbar } from './components/Toolbar';
import { TabBar } from './components/TabBar';
import { SpriteMapLoader } from './components/SpriteMapLoader';
import { SpriteGrid } from './components/SpriteGrid';
import { FramePreview } from './components/FramePreview';
import { ItemEditor } from './components/ItemEditor';
import './styles/app.css';

function TabContent() {
  const { appState } = useApp();
  const activeTab = appState.tabs.find((t) => t.id === appState.activeTabId);
  if (!activeTab) return null;

  return (
    <TabProjectProvider tabId={activeTab.id}>
      <div className="main-layout">
        <aside className="sidebar">
          <SpriteMapLoader />
          <FramePreview />
        </aside>
        <main className="content">
          <SpriteGrid />
        </main>
        <aside className="sidebar sidebar-right">
          <ItemEditor />
        </aside>
      </div>
    </TabProjectProvider>
  );
}

function App() {
  return (
    <AppProvider>
      <div className="app">
        <Toolbar />
        <TabBar />
        <TabContent />
      </div>
    </AppProvider>
  );
}

export default App;
