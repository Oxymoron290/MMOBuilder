import React, { useState, useEffect, useCallback } from 'react';
import { useProject } from '../context/ProjectContext';
import { SpriteMapProject, ItemDefinition } from '../types';

export function SpriteMapLoader() {
  const { state, dispatch } = useProject();
  const { project } = state;
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // ── Build export JSON (merging drafts) ──
  const buildExportJson = useCallback(() => {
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
    const cleanedItems = sortedItems.map((item) => {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(item)) {
        if (v !== '' && v !== null && v !== undefined) {
          clean[k] = v;
        }
      }
      return clean;
    }).filter((item) => {
      // Exclude items that only have atlas and frameIndex (no real data)
      const keys = Object.keys(item).filter((k) => k !== 'atlas' && k !== 'frameIndex');
      return keys.length > 0;
    });
    output[project.collectionName] = cleanedItems;
    return JSON.stringify(output, null, 2);
  }, [project, state.drafts]);

  // ── Save handler ──
  const handleSave = useCallback(async () => {
    let filePath = state.savedFilePath;
    if (!filePath) {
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
  }, [state.savedFilePath, state.imagePath, project, state.drafts, dispatch, buildExportJson]);

  // ── Open handler ──
  const handleOpen = async () => {
    const filePath = await window.electronAPI.openJsonFileDialog();
    if (!filePath) return;
    try {
      const content = await window.electronAPI.readFile(filePath);
      const data = JSON.parse(content);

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
    } catch {
      alert('Failed to load project file. Make sure it is valid JSON.');
    }
  };

  // ── New handler ──
  const handleNew = () => {
    if (project.items.length > 0) {
      const confirmed = confirm('Start a new project? Unsaved changes will be lost.');
      if (!confirmed) return;
    }
    dispatch({ type: 'NEW_PROJECT' });
  };

  // ── Ctrl+S ──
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

  // ── Load sprite map image ──
  const handleLoadImage = async () => {
    const filePath = await window.electronAPI.openFileDialog([
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
    ]);
    if (!filePath) return;
    const dataUrl = await window.electronAPI.readImageAsDataUrl(filePath);
    dispatch({ type: 'SET_IMAGE', imageDataUrl: dataUrl, imagePath: filePath });

    const fileName = filePath.replace(/\\/g, '/').split('/').pop()?.replace(/\.[^.]+$/, '') || 'items';
    const normalizedName = fileName.toLowerCase().replace(/\s+/g, '_');
    dispatch({ type: 'SET_PROJECT_ID', id: normalizedName });
    dispatch({ type: 'SET_COLLECTION_NAME', collectionName: normalizedName });

    // Track the frameWidth to use for column calculation
    let finalFrameWidth = project.frameWidth;
    let finalFrameHeight = project.frameHeight;

    const jsonPath = filePath.replace(/\.[^.]+$/, '.json');
    try {
      const exists = await window.electronAPI.fileExists(jsonPath);
      if (exists) {
        const content = await window.electronAPI.readFile(jsonPath);
        const data = JSON.parse(content);

        let collectionName = normalizedName;
        let items: ItemDefinition[] = [];
        const knownKeys = new Set(['id', 'image', 'frameWidth', 'frameHeight', 'columns', 'category']);
        for (const key of Object.keys(data)) {
          if (!knownKeys.has(key) && Array.isArray(data[key])) {
            collectionName = key;
            items = data[key];
            break;
          }
        }

        finalFrameWidth = data.frameWidth || 64;
        finalFrameHeight = data.frameHeight || 64;

        const loadedProject: SpriteMapProject = {
          id: data.id || normalizedName,
          image: filePath,
          frameWidth: finalFrameWidth,
          frameHeight: data.frameHeight || 64,
          columns: data.columns || 10, // will be overridden below
          collectionName,
          category: data.category || 'weapon',
          items,
        };

        dispatch({
          type: 'LOAD_PROJECT',
          project: loadedProject,
          imageDataUrl: dataUrl,
          imagePath: filePath,
        });
        dispatch({ type: 'SET_SAVED_FILE_PATH', path: jsonPath });
      }
    } catch {
      // No matching JSON or parse error — continue with fresh project
    }

    // Auto-calculate columns from actual image dimensions
    const img = new Image();
    img.onload = () => {
      const cols = Math.floor(img.width / finalFrameWidth);
      if (cols > 0) {
        dispatch({
          type: 'SET_GRID_PARAMS',
          frameWidth: finalFrameWidth,
          frameHeight: finalFrameHeight,
          columns: cols,
        });
      }
    };
    img.src = dataUrl;
  };

  return (
    <div className="sprite-map-loader">
      <h3>Sprite Map Setup</h3>
      <div className="loader-actions">
        <button onClick={handleNew} className="btn">New</button>
        <button onClick={handleOpen} className="btn">Open</button>
        <button onClick={handleSave} className="btn btn-primary" disabled={!state.imageDataUrl}>
          Save
        </button>
        <span className="item-count">
          {project.items.length} item{project.items.length !== 1 ? 's' : ''}
        </span>
        {saveStatus && <span className="save-status">{saveStatus}</span>}
      </div>
      <div className="loader-controls">
        <button onClick={handleLoadImage} className="btn btn-primary">
          Load Sprite Map
        </button>

        <div className="form-row">
          <label>
            Project ID
            <input
              type="text"
              value={project.id}
              onChange={(e) => dispatch({ type: 'SET_PROJECT_ID', id: e.target.value })}
              placeholder="e.g. axes_v1"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Collection Name
            <input
              type="text"
              value={project.collectionName}
              onChange={(e) => dispatch({ type: 'SET_COLLECTION_NAME', collectionName: e.target.value })}
              placeholder="e.g. axes"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Category
            <select
              value={project.category}
              onChange={(e) => dispatch({ type: 'SET_CATEGORY', category: e.target.value as 'weapon' | 'armor' })}
            >
              <option value="weapon">Weapon</option>
              <option value="armor">Armor</option>
            </select>
          </label>
        </div>

        <div className="form-row grid-params">
          <label>
            Frame Width
            <input
              type="number"
              min={1}
              value={project.frameWidth}
              onChange={(e) => {
                const fw = Number(e.target.value);
                let cols = project.columns;
                if (state.imageDataUrl) {
                  const img = new Image();
                  img.src = state.imageDataUrl;
                  if (img.width && fw > 0) cols = Math.floor(img.width / fw);
                }
                dispatch({
                  type: 'SET_GRID_PARAMS',
                  frameWidth: fw,
                  frameHeight: project.frameHeight,
                  columns: cols > 0 ? cols : 1,
                });
              }}
            />
          </label>
          <label>
            Frame Height
            <input
              type="number"
              min={1}
              value={project.frameHeight}
              onChange={(e) =>
                dispatch({
                  type: 'SET_GRID_PARAMS',
                  frameWidth: project.frameWidth,
                  frameHeight: Number(e.target.value),
                  columns: project.columns,
                })
              }
            />
          </label>
          <label>
            Columns
            <input
              type="number"
              min={1}
              value={project.columns}
              onChange={(e) =>
                dispatch({
                  type: 'SET_GRID_PARAMS',
                  frameWidth: project.frameWidth,
                  frameHeight: project.frameHeight,
                  columns: Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      </div>

      {state.imagePath && (
        <div className="loaded-info">
          <small>Loaded: {state.imagePath}</small>
        </div>
      )}
    </div>
  );
}
