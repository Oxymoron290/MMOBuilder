import React, { useState, useEffect, useCallback } from 'react';
import { useProject } from '../context/ProjectContext';
import { SpriteMapProject, ItemDefinition } from '../types';
import { Settings } from './Settings';

export function Toolbar() {
  const { state, dispatch } = useProject();
  const { project } = state;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const buildExportJson = () => {
    // Merge drafts into items so unsaved edits are included
    const mergedItems = [...project.items];
    for (const [frameIdxStr, draft] of Object.entries(state.drafts)) {
      const frameIdx = Number(frameIdxStr);
      const idx = mergedItems.findIndex((i) => i.frameIndex === frameIdx);
      if (idx >= 0) {
        mergedItems[idx] = draft;
      } else {
        mergedItems.push(draft);
      }
    }
    const output: Record<string, unknown> = {
      id: project.id,
      image: project.image,
      frameWidth: project.frameWidth,
      frameHeight: project.frameHeight,
      columns: project.columns,
      category: project.category,
    };
    const sortedItems = mergedItems.sort((a, b) => a.frameIndex - b.frameIndex);
    // Strip empty/null/undefined properties from each item
    const cleanedItems = sortedItems.map((item) => {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(item)) {
        if (v !== '' && v !== null && v !== undefined) {
          clean[k] = v;
        }
      }
      return clean;
    });
    output[project.collectionName] = cleanedItems;
    return JSON.stringify(output, null, 2);
  };

  const handleSave = useCallback(async () => {
    let filePath = state.savedFilePath;

    if (!filePath) {
      // No previously saved path — show dialog
      let defaultPath: string | undefined;
      if (state.imagePath) {
        defaultPath = state.imagePath.replace(/\.[^.]+$/, '.json');
      } else if (project.id) {
        defaultPath = `${project.id}.json`;
      } else {
        defaultPath = 'sprite_map.json';
      }
      filePath = await window.electronAPI.saveFileDialog(defaultPath);
      if (!filePath) return;
      dispatch({ type: 'SET_SAVED_FILE_PATH', path: filePath });
    }

    const json = buildExportJson();
    await window.electronAPI.writeFile(filePath, json);
    dispatch({ type: 'COMMIT_DRAFTS' });
    setSaveStatus('Saved!');
    setTimeout(() => setSaveStatus(null), 2000);
  }, [state.savedFilePath, state.imagePath, state.drafts, project, dispatch]);

  const handleOpen = async () => {
    const filePath = await window.electronAPI.openJsonFileDialog();
    if (!filePath) return;
    try {
      const content = await window.electronAPI.readFile(filePath);
      const data = JSON.parse(content);

      // Find the collection name (first key that maps to an array)
      let collectionName = 'items';
      let items: ItemDefinition[] = [];
      const knownKeys = new Set(['id', 'image', 'frameWidth', 'frameHeight', 'columns']);
      for (const key of Object.keys(data)) {
        if (!knownKeys.has(key) && Array.isArray(data[key])) {
          collectionName = key;
          items = data[key];
          break;
        }
      }

      const loadedProject: SpriteMapProject = {
        id: data.id || '',
        image: data.image || '',
        frameWidth: data.frameWidth || 64,
        frameHeight: data.frameHeight || 64,
        columns: data.columns || 10,
        collectionName,
        category: data.category || 'weapon',
        items,
      };

      // Load the image if the path exists
      let imageDataUrl = '';
      if (loadedProject.image) {
        try {
          imageDataUrl = await window.electronAPI.readImageAsDataUrl(loadedProject.image);
        } catch {
          alert('Could not load image from saved path. Please re-load the sprite map image.');
        }
      }

      dispatch({
        type: 'LOAD_PROJECT',
        project: loadedProject,
        imageDataUrl,
        imagePath: loadedProject.image,
      });
      dispatch({ type: 'SET_SAVED_FILE_PATH', path: filePath });
    } catch (err) {
      alert('Failed to load project file. Make sure it is valid JSON.');
    }
  };

  const handleNew = () => {
    if (project.items.length > 0) {
      const confirmed = confirm('Start a new project? Unsaved changes will be lost.');
      if (!confirmed) return;
    }
    dispatch({ type: 'NEW_PROJECT' });
  };

  // Ctrl+S keyboard shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  return (
    <div className="toolbar">
      <div className="toolbar-brand">
        <h2>MMO Builder</h2>
      </div>
      <div className="toolbar-actions">
        <button onClick={handleNew} className="btn">New</button>
        <button onClick={handleOpen} className="btn">Open</button>
        <button onClick={handleSave} className="btn btn-primary" disabled={!state.imageDataUrl}>
          Save
        </button>
        <span className="item-count">
          {project.items.length} item{project.items.length !== 1 ? 's' : ''} defined
        </span>
        {saveStatus && <span className="save-status">{saveStatus}</span>}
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
