import React from 'react';
import { AppProvider, useApp, TabProjectProvider } from './context/ProjectContext';
import { Toolbar } from './components/Toolbar';
import { TabBar, GAME_CONFIG_TAB_ID } from './components/TabBar';
import { SpriteMapLoader } from './components/SpriteMapLoader';
import { SpriteGrid } from './components/SpriteGrid';
import { FramePreview } from './components/FramePreview';
import { ItemEditor } from './components/ItemEditor';
import { GameConfigEditor } from './components/GameConfigEditor';
import { CityEditor } from './components/CityEditor';
import { NpcEditor } from './components/NpcEditor';
import './styles/app.css';

function TabContent() {
  const { appState } = useApp();

  if (appState.activeTabId === GAME_CONFIG_TAB_ID) {
    return (
      <div className="main-layout">
        <div className="game-config-container">
          <GameConfigEditor />
        </div>
      </div>
    );
  }

  // City tab
  const cityMatch = appState.activeTabId.match(/^city-(\d+)$/);
  if (cityMatch) {
    return (
      <div className="main-layout">
        <CityEditor cityIndex={Number(cityMatch[1])} />
      </div>
    );
  }

  // NPC tab
  const npcMatch = appState.activeTabId.match(/^npc-(\d+)$/);
  if (npcMatch) {
    return (
      <div className="main-layout">
        <NpcEditor npcIndex={Number(npcMatch[1])} />
      </div>
    );
  }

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
