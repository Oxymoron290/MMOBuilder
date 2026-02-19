import React from 'react';
import { ProjectProvider } from './context/ProjectContext';
import { Toolbar } from './components/Toolbar';
import { SpriteMapLoader } from './components/SpriteMapLoader';
import { SpriteGrid } from './components/SpriteGrid';
import { FramePreview } from './components/FramePreview';
import { ItemEditor } from './components/ItemEditor';
import './styles/app.css';

function App() {
  return (
    <ProjectProvider>
      <div className="app">
        <Toolbar />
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
      </div>
    </ProjectProvider>
  );
}

export default App;
