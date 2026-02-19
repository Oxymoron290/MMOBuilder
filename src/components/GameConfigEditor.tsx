import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/ProjectContext';
import { GameConfig, createDefaultGameConfig } from '../types';

function DynamicList({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const [newValue, setNewValue] = useState('');

  const handleAdd = () => {
    const trimmed = newValue.trim();
    if (trimmed && !items.includes(trimmed)) {
      onChange([...items, trimmed]);
      setNewValue('');
    }
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="dynamic-list">
      <label className="dynamic-list-label">{label}</label>
      <div className="dynamic-list-items">
        {items.map((item, i) => (
          <div key={i} className="dynamic-list-item">
            <span>{item}</span>
            <button
              className="dynamic-list-remove"
              onClick={() => handleRemove(i)}
              title={`Remove ${item}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="dynamic-list-add">
        <input
          type="text"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Add ${label.toLowerCase()}...`}
        />
        <button className="btn" onClick={handleAdd} disabled={!newValue.trim()}>
          +
        </button>
      </div>
    </div>
  );
}

export function GameConfigEditor() {
  const { appState, appDispatch } = useApp();
  const { gameConfig, gameConfigPath, gameConfigDirty } = appState;
  const [saveStatus, setSaveStatus] = useState('');

  const handleChange = (field: keyof GameConfig, value: string | number | '') => {
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { [field]: value } });
  };

  const handleListChange = (field: 'classes' | 'races', items: string[]) => {
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { [field]: items } });
  };

  const buildExportJson = useCallback((): string => {
    const output: Record<string, unknown> = {};
    const config = gameConfig;
    if (config.worldName) output.worldName = config.worldName;
    if (config.currencyName) output.currencyName = config.currencyName;
    if (config.startingGold !== '' && config.startingGold !== null) output.startingGold = config.startingGold;
    if (config.levelCap !== '' && config.levelCap !== null) output.levelCap = config.levelCap;
    if (config.statCap !== '' && config.statCap !== null) output.statCap = config.statCap;
    if (config.classes.length > 0) output.classes = config.classes;
    if (config.races.length > 0) output.races = config.races;
    return JSON.stringify(output, null, 2);
  }, [gameConfig]);

  const handleSave = useCallback(async () => {
    let filePath = gameConfigPath;
    if (!filePath) {
      filePath = await window.electronAPI.saveFileDialog('game-config.json');
      if (!filePath) return;
      appDispatch({ type: 'SET_GAME_CONFIG_PATH', path: filePath });
    }
    const json = buildExportJson();
    const success = await window.electronAPI.writeFile(filePath, json);
    if (success) {
      appDispatch({ type: 'SET_GAME_CONFIG_DIRTY', dirty: false });
      setSaveStatus('Saved!');
      setTimeout(() => setSaveStatus(''), 2000);
    }
  }, [gameConfigPath, buildExportJson, appDispatch]);

  const handleOpen = async () => {
    const filePath = await window.electronAPI.openJsonFileDialog();
    if (!filePath) return;
    try {
      const content = await window.electronAPI.readFile(filePath);
      const data = JSON.parse(content);
      const config: GameConfig = {
        ...createDefaultGameConfig(),
        worldName: data.worldName || '',
        currencyName: data.currencyName || '',
        startingGold: data.startingGold ?? '',
        levelCap: data.levelCap ?? '',
        statCap: data.statCap ?? '',
        classes: Array.isArray(data.classes) ? data.classes : [],
        races: Array.isArray(data.races) ? data.races : [],
      };
      appDispatch({ type: 'SET_GAME_CONFIG', config });
      appDispatch({ type: 'SET_GAME_CONFIG_PATH', path: filePath });
    } catch {
      alert('Failed to load game config file.');
    }
  };

  const handleNew = () => {
    if (gameConfigDirty) {
      const confirmed = confirm('Discard unsaved game config changes?');
      if (!confirmed) return;
    }
    appDispatch({ type: 'SET_GAME_CONFIG', config: createDefaultGameConfig() });
    appDispatch({ type: 'SET_GAME_CONFIG_PATH', path: null });
  };

  // Ctrl+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSave]);

  return (
    <div className="game-config-editor">
      <h3>⚙ Game Configuration</h3>

      <div className="loader-actions">
        <button className="btn" onClick={handleNew}>📄 New</button>
        <button className="btn" onClick={handleOpen}>📂 Open</button>
        <button className="btn btn-primary" onClick={handleSave}>💾 Save</button>
        {saveStatus && <span className="save-status">{saveStatus}</span>}
        {gameConfigDirty && <span className="config-dirty">●</span>}
      </div>

      {gameConfigPath && (
        <div className="loaded-info">
          <small>File: {gameConfigPath}</small>
        </div>
      )}

      <div className="config-form">
        <div className="form-row">
          <label>
            World Name
            <input
              type="text"
              value={gameConfig.worldName}
              onChange={(e) => handleChange('worldName', e.target.value)}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Currency Name
            <input
              type="text"
              value={gameConfig.currencyName}
              onChange={(e) => handleChange('currencyName', e.target.value)}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Starting Gold
            <input
              type="number"
              value={gameConfig.startingGold}
              onChange={(e) => handleChange('startingGold', e.target.value === '' ? '' : Number(e.target.value))}
              min={0}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Level Cap
            <input
              type="number"
              value={gameConfig.levelCap}
              onChange={(e) => handleChange('levelCap', e.target.value === '' ? '' : Number(e.target.value))}
              min={1}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Stat Cap
            <input
              type="number"
              value={gameConfig.statCap}
              onChange={(e) => handleChange('statCap', e.target.value === '' ? '' : Number(e.target.value))}
              min={1}
            />
          </label>
        </div>

        <DynamicList
          label="Classes"
          items={gameConfig.classes}
          onChange={(items) => handleListChange('classes', items)}
        />

        <DynamicList
          label="Races"
          items={gameConfig.races}
          onChange={(items) => handleListChange('races', items)}
        />
      </div>
    </div>
  );
}
