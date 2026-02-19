import React from 'react';
import { useProject } from '../context/ProjectContext';
import { SpriteMapProject, ItemDefinition } from '../types';

export function SpriteMapLoader() {
  const { state, dispatch } = useProject();
  const { project } = state;

  const handleLoadImage = async () => {
    const filePath = await window.electronAPI.openFileDialog([
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
    ]);
    if (!filePath) return;
    const dataUrl = await window.electronAPI.readImageAsDataUrl(filePath);
    dispatch({ type: 'SET_IMAGE', imageDataUrl: dataUrl, imagePath: filePath });

    // Derive project id and collection name from filename
    const fileName = filePath.replace(/\\/g, '/').split('/').pop()?.replace(/\.[^.]+$/, '') || 'items';
    const normalizedName = fileName.toLowerCase().replace(/\s+/g, '_');
    dispatch({ type: 'SET_PROJECT_ID', id: normalizedName });
    dispatch({ type: 'SET_COLLECTION_NAME', collectionName: normalizedName });

    // Attempt to auto-load a matching JSON file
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

        const loadedProject: SpriteMapProject = {
          id: data.id || normalizedName,
          image: filePath,
          frameWidth: data.frameWidth || 64,
          frameHeight: data.frameHeight || 64,
          columns: data.columns || 10,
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
  };

  return (
    <div className="sprite-map-loader">
      <h3>Sprite Map Setup</h3>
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
              onChange={(e) =>
                dispatch({
                  type: 'SET_GRID_PARAMS',
                  frameWidth: Number(e.target.value),
                  frameHeight: project.frameHeight,
                  columns: project.columns,
                })
              }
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
