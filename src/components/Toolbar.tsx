import React, { useState } from 'react';
import { Settings } from './Settings';

export function Toolbar() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="toolbar">
      <div className="toolbar-brand">
        <h2>MMO Builder</h2>
      </div>
      <div className="toolbar-actions">
        <button onClick={() => setSettingsOpen(true)} className="btn btn-settings" title="AI Settings">
          ⚙️
        </button>
      </div>
      <Settings
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={() => window.dispatchEvent(new Event('ai-settings-changed'))}
      />
    </div>
  );
}
