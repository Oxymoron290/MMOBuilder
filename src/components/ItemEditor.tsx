import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useProject, useApp, createDefaultItem } from '../context/ProjectContext';
import { ItemDefinition } from '../types';

const ITEM_FIELDS_TOP: { key: keyof ItemDefinition; label: string; type: 'text' | 'number' }[] = [
  { key: 'id', label: 'ID', type: 'text' },
  { key: 'name', label: 'Name', type: 'text' },
];

const TIER_OPTIONS = ['', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'special'];
const ARMOR_TYPE_OPTIONS = ['', 'helmet', 'body armor', 'gloves', 'boots'];
const ARMOR_WEIGHT_OPTIONS = ['', 'heavy', 'light', 'none'];

const ITEM_FIELDS_MID: { key: keyof ItemDefinition; label: string; type: 'text' | 'number' }[] = [
  { key: 'cost', label: 'Cost', type: 'text' },
];

const WEAPON_FIELDS: { key: keyof ItemDefinition; label: string; type: 'text' | 'number' }[] = [
  { key: 'damage1', label: 'Damage 1', type: 'text' },
  { key: 'damage2', label: 'Damage 2', type: 'text' },
  { key: 'lvl_req', label: 'Level Requirement', type: 'text' },
];

const ARMOR_FIELDS: { key: keyof ItemDefinition; label: string; type: 'text' | 'number' }[] = [
  { key: 'defence1', label: 'Defence 1', type: 'text' },
  { key: 'defence2', label: 'Defence 2', type: 'text' },
  { key: 'lvl_req', label: 'Level Requirement', type: 'text' },
];

const ITEM_FIELDS_REQ: { key: keyof ItemDefinition; label: string; type: 'text' | 'number' }[] = [
  { key: 'str_req', label: 'Strength Req', type: 'text' },
  { key: 'agil_req', label: 'Agility Req', type: 'text' },
  { key: 'def_req', label: 'Defence Req', type: 'text' },
  { key: 'dex_req', label: 'Dexterity Req', type: 'text' },
  { key: 'int_req', label: 'Intelligence Req', type: 'text' },
  { key: 'wis_req', label: 'Wisdom Req', type: 'text' },
  { key: 'con_req', label: 'Constitution Req', type: 'text' },
  { key: 'cha_req', label: 'Charisma Req', type: 'text' },
  { key: 'socket_count', label: 'Socket Count', type: 'text' },
];

function extractFrameAsBase64(
  imageDataUrl: string,
  frameIndex: number,
  frameWidth: number,
  frameHeight: number,
  columns: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = frameWidth;
      canvas.height = frameHeight;
      const ctx = canvas.getContext('2d')!;
      const srcX = (frameIndex % columns) * frameWidth;
      const srcY = Math.floor(frameIndex / columns) * frameHeight;
      ctx.drawImage(img, srcX, srcY, frameWidth, frameHeight, 0, 0, frameWidth, frameHeight);
      const dataUrl = canvas.toDataURL('image/png');
      // Strip the data:image/png;base64, prefix
      resolve(dataUrl.split(',')[1]);
    };
    img.onerror = reject;
    img.src = imageDataUrl;
  });
}

export function ItemEditor() {
  const { state, dispatch } = useProject();
  const { appState } = useApp();
  const { project, selectedFrameIndex, imageDataUrl, drafts } = state;
  const gameConfig = appState.gameConfig;
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const prevFrameRef = useRef<number | null>(null);
  const prevProjectIdRef = useRef<string>(project.id);

  // Check if AI is configured
  useEffect(() => {
    const checkAI = () => {
      window.electronAPI.getAISettings().then((settings) => {
        setAiConfigured(!!settings.apiKey);
      }).catch(() => setAiConfigured(false));
    };
    checkAI();
    window.addEventListener('ai-settings-changed', checkAI);
    return () => window.removeEventListener('ai-settings-changed', checkAI);
  }, []);

  const existingItem = selectedFrameIndex !== null
    ? project.items.find((i) => i.frameIndex === selectedFrameIndex)
    : undefined;

  // Always merge with default to ensure all fields exist (backward compat with old saves)
  const [formData, setFormData] = useState<ItemDefinition>(() => ({
    ...createDefaultItem(project.id, selectedFrameIndex ?? 0),
    ...(existingItem || {}),
  }));

  // Save draft of previous frame and load new frame (draft or saved or default)
  useEffect(() => {
    // When switching tabs (project changed), skip draft save to avoid cross-tab contamination
    if (prevProjectIdRef.current !== project.id) {
      prevProjectIdRef.current = project.id;
      prevFrameRef.current = selectedFrameIndex;
    } else if (prevFrameRef.current !== null && prevFrameRef.current !== selectedFrameIndex && selectedFrameIndex !== null && selectedFrameIndex >= 0) {
      // Save current form as draft for the previous frame only if it differs from saved
      const prevSaved = project.items.find((i) => i.frameIndex === prevFrameRef.current);
      const prevDefault = createDefaultItem(project.id, prevFrameRef.current!);
      const baseline = { ...prevDefault, ...(prevSaved || {}) };
      const hasChanges = JSON.stringify(formData) !== JSON.stringify(baseline);
      if (hasChanges) {
        dispatch({ type: 'SAVE_DRAFT', frameIndex: prevFrameRef.current, item: formData });
      } else {
        dispatch({ type: 'CLEAR_DRAFT', frameIndex: prevFrameRef.current });
      }
    }
    prevFrameRef.current = selectedFrameIndex;

    if (selectedFrameIndex === null || selectedFrameIndex < 0) return;
    // Load: saved item takes priority, then draft, then default
    const draft = drafts[selectedFrameIndex];
    const saved = project.items.find((i) => i.frameIndex === selectedFrameIndex);
    const base = createDefaultItem(project.id, selectedFrameIndex);
    const loaded = { ...base, ...(draft || saved || {}) };
    setFormData(loaded);
    setAiError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFrameIndex, project.id]);

  const handleAutoFill = useCallback(async () => {
    if (selectedFrameIndex === null || !imageDataUrl) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const frameBase64 = await extractFrameAsBase64(
        imageDataUrl,
        selectedFrameIndex,
        project.frameWidth,
        project.frameHeight,
        project.columns
      );
      const suggestions = await window.electronAPI.analyzeFrame(
        frameBase64,
        selectedFrameIndex,
        project.id,
        project.collectionName,
        project.category,
        JSON.stringify(project.items),
        JSON.stringify(formData)
      );
      // Merge suggestions into form data, keeping atlas and frameIndex
      const updated = {
        ...formData,
        ...suggestions,
        atlas: project.id,
        frameIndex: selectedFrameIndex,
      };
      setFormData(updated);
      dispatch({ type: 'SAVE_DRAFT', frameIndex: selectedFrameIndex, item: updated });
    } catch (err: any) {
      setAiError(err?.message || 'AI analysis failed');
    } finally {
      setAiLoading(false);
    }
  }, [selectedFrameIndex, imageDataUrl, project]);

  if (selectedFrameIndex === null) {
    return (
      <div className="item-editor">
        <h3>Item Editor</h3>
        <p className="placeholder-text">Select a frame to edit its attributes.</p>
      </div>
    );
  }

  const handleChange = (key: keyof ItemDefinition, value: string) => {
    const updated = { ...formData, [key]: value };
    setFormData(updated);
    dispatch({ type: 'SAVE_DRAFT', frameIndex: selectedFrameIndex, item: { ...updated, atlas: project.id, frameIndex: selectedFrameIndex } });
  };

  const handleRemove = () => {
    dispatch({ type: 'REMOVE_ITEM', frameIndex: selectedFrameIndex });
    dispatch({ type: 'CLEAR_DRAFT', frameIndex: selectedFrameIndex });
    setFormData(createDefaultItem(project.id, selectedFrameIndex));
  };

  const handleReset = async () => {
    // Reset to the on-disk saved file version
    const filePath = state.savedFilePath;
    if (filePath) {
      try {
        const content = await window.electronAPI.readFile(filePath);
        const data = JSON.parse(content);
        // Find the collection array
        const knownKeys = new Set(['id', 'image', 'frameWidth', 'frameHeight', 'columns', 'category']);
        let items: any[] = [];
        for (const key of Object.keys(data)) {
          if (!knownKeys.has(key) && Array.isArray(data[key])) {
            items = data[key];
            break;
          }
        }
        const savedItem = items.find((i: any) => Number(i.frameIndex) === selectedFrameIndex);
        const base = createDefaultItem(project.id, selectedFrameIndex);
        setFormData({ ...base, ...(savedItem || {}) });
        dispatch({ type: 'CLEAR_DRAFT', frameIndex: selectedFrameIndex });
        if (savedItem) {
          dispatch({ type: 'UPDATE_ITEM', item: { ...base, ...savedItem } });
        } else {
          dispatch({ type: 'REMOVE_ITEM', frameIndex: selectedFrameIndex });
        }
        return;
      } catch {
        // Fall through to default reset
      }
    }
    // No saved file — reset to defaults
    setFormData(createDefaultItem(project.id, selectedFrameIndex));
    dispatch({ type: 'CLEAR_DRAFT', frameIndex: selectedFrameIndex });
    dispatch({ type: 'REMOVE_ITEM', frameIndex: selectedFrameIndex });
  };

  const hasDraft = selectedFrameIndex !== null && selectedFrameIndex in drafts;

  return (
    <div className="item-editor">
      <h3>Item Editor — Frame #{selectedFrameIndex}</h3>
      <div className="editor-fields">
        <div className="form-row readonly">
          <label>
            Atlas
            <input type="text" value={project.id} readOnly />
          </label>
          <label>
            Frame Index
            <input type="number" value={selectedFrameIndex} readOnly />
          </label>
        </div>
        {ITEM_FIELDS_TOP.map(({ key, label, type }) => (
          <div className="form-row" key={key}>
            <label>
              {label}
              <input
                type={type}
                value={String(formData[key])}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={label}
              />
            </label>
          </div>
        ))}
        {project.category === 'weapon' && (
          <div className="form-row">
            <label>
              Type
              <input
                type="text"
                value={formData.type}
                onChange={(e) => handleChange('type', e.target.value)}
                placeholder="e.g. sword, axe, staff"
              />
            </label>
          </div>
        )}
        {project.category === 'armor' && (
          <>
            <div className="form-row">
              <label>
                Type
                <select
                  value={formData.type}
                  onChange={(e) => handleChange('type', e.target.value)}
                >
                  <option value="">— Select Type —</option>
                  {ARMOR_TYPE_OPTIONS.filter(t => t).map((t) => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>
                Weight
                <select
                  value={formData.weight}
                  onChange={(e) => handleChange('weight', e.target.value)}
                >
                  <option value="">— Select Weight —</option>
                  {ARMOR_WEIGHT_OPTIONS.filter(t => t).map((t) => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}
        <div className="form-row">
          <label>
            Tier
            <select
              value={formData.tier}
              onChange={(e) => handleChange('tier', e.target.value)}
            >
              <option value="">— Select Tier —</option>
              {TIER_OPTIONS.filter(t => t).map((t) => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>
            Race
            <select value={formData.race} onChange={(e) => handleChange('race', e.target.value)}>
              <option value="">— Select Race —</option>
              {gameConfig.races.map((r) => (
                <option key={r.name} value={r.name}>{r.name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>
            Class
            <select value={formData.iclass} onChange={(e) => handleChange('iclass', e.target.value)}>
              <option value="">— Select Class —</option>
              {gameConfig.classes.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
        </div>
        {ITEM_FIELDS_MID.map(({ key, label, type }) => (
          <div className="form-row" key={key}>
            <label>
              {label}
              <input
                type={type}
                value={String(formData[key])}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={label}
              />
            </label>
          </div>
        ))}
        {project.category === 'weapon' && WEAPON_FIELDS.map(({ key, label, type }) => (
          <div className="form-row" key={key}>
            <label>
              {label}
              <input
                type={type}
                value={String(formData[key])}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={label}
              />
            </label>
          </div>
        ))}
        {project.category === 'armor' && ARMOR_FIELDS.map(({ key, label, type }) => (
          <div className="form-row" key={key}>
            <label>
              {label}
              <input
                type={type}
                value={String(formData[key])}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={label}
              />
            </label>
          </div>
        ))}
        {ITEM_FIELDS_REQ.filter(({ key }) => key !== 'def_req' || project.category === 'armor').map(({ key, label, type }) => (
          <div className="form-row" key={key}>
            <label>
              {label}
              <input
                type={type}
                value={String(formData[key])}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={label}
              />
            </label>
          </div>
        ))}
      </div>
      {aiError && <div className="ai-error">{aiError}</div>}
      <div className="editor-actions">
        {aiConfigured && (
          <button
            onClick={handleAutoFill}
            className="btn btn-ai"
            disabled={aiLoading || !imageDataUrl}
            title="Use AI to suggest attributes for this frame"
          >
            {aiLoading ? '⏳ Analyzing...' : '✨ Auto-fill with AI'}
          </button>
        )}
        <button onClick={handleReset} className="btn" title="Reset to last saved values">
          Reset
        </button>
        {existingItem && (
          <button onClick={handleRemove} className="btn btn-danger">
            Remove Item
          </button>
        )}
      </div>
    </div>
  );
}
