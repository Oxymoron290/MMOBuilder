import React, { useState } from 'react';
import { useApp } from '../context/ProjectContext';
import { NpcDef, NPC_STAT_FIELDS, SpriteMapRef } from '../types';

const STAT_LABELS: Record<string, string> = {
  level: 'Level',
  agility: 'Agility',
  strength: 'Strength',
  dexterity: 'Dexterity',
  intelligence: 'Intelligence',
  wisdom: 'Wisdom',
  constitution: 'Constitution',
  charisma: 'Charisma',
};

interface NpcEditorProps {
  initial: NpcDef;
  onSave: (npc: NpcDef) => void;
  onCancel: () => void;
}

export function NpcEditor({ initial, onSave, onCancel }: NpcEditorProps) {
  const { appState } = useApp();
  const [form, setForm] = useState<NpcDef>({ ...initial, inventory: [...initial.inventory] });
  const [inventoryInput, setInventoryInput] = useState('');
  const [spriteMap, setSpriteMap] = useState<SpriteMapRef | undefined>(initial.spriteMap);

  const configDir = appState.gameConfigPath?.replace(/\\/g, '/').replace(/\/[^/]+$/, '');

  const allItemIds: string[] = [];
  for (const tab of appState.tabs) {
    for (const item of tab.projectState.project.items) {
      if (item.id && !allItemIds.includes(item.id)) allItemIds.push(item.id);
    }
  }

  const handleChange = (field: keyof NpcDef, value: string | number | '') => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePortraitBrowse = async () => {
    const filePath = await window.electronAPI.openFileDialog([
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
    ]);
    if (!filePath) return;
    const fileName = filePath.replace(/\\/g, '/').split('/').pop() || '';
    if (configDir) {
      const dest = `${configDir}/${fileName}`.replace(/\//g, '\\');
      const normalSrc = filePath.replace(/\\/g, '/');
      if (normalSrc !== `${configDir}/${fileName}`) {
        try { await window.electronAPI.copyFile(filePath, dest); } catch { /* already there */ }
      }
    }
    setForm((prev) => ({ ...prev, portraitImage: fileName }));
  };

  const handleSpriteMapBrowse = async () => {
    const filePath = await window.electronAPI.openFileDialog([
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
    ]);
    if (!filePath) return;
    const fileName = filePath.replace(/\\/g, '/').split('/').pop() || '';
    const baseName = fileName.replace(/\.[^.]+$/, '');
    setSpriteMap({ name: baseName, fileName, category: 'weapon', configFile: `${baseName}.json` });
  };

  const handleStatChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value === '' ? '' : Number(value) }));
  };

  const handleAddInventoryItem = (itemId: string) => {
    if (itemId && !form.inventory.includes(itemId)) {
      setForm((prev) => ({ ...prev, inventory: [...prev.inventory, itemId] }));
    }
    setInventoryInput('');
  };

  const handleRemoveInventoryItem = (index: number) => {
    setForm((prev) => ({ ...prev, inventory: prev.inventory.filter((_, i) => i !== index) }));
  };

  const handleSave = () => {
    if (!form.name.trim()) { alert('NPC name is required.'); return; }
    const npc = { ...form, spriteMap };
    if (!spriteMap) delete npc.spriteMap;
    onSave(npc);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal-content modal-large">
        <h3>👤 Edit NPC</h3>

        <div className="modal-body">
          <div className="form-row">
            <label>
              Name
              <input type="text" value={form.name} onChange={(e) => handleChange('name', e.target.value)} autoFocus />
            </label>
          </div>

          <div className="form-row">
            <label>
              Description
              <textarea value={form.description} onChange={(e) => handleChange('description', e.target.value)} rows={3} />
            </label>
          </div>

          <div className="form-row">
            <label>
              Race
              <select value={form.race} onChange={(e) => handleChange('race', e.target.value)}>
                <option value="">— Select Race —</option>
                {appState.gameConfig.races.map((r, i) => (
                  <option key={i} value={r.name}>{r.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label>
              Class
              <select value={form.class} onChange={(e) => handleChange('class', e.target.value)}>
                <option value="">— Select Class —</option>
                {appState.gameConfig.classes.map((c, i) => (
                  <option key={i} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label>
              Home City
              <select value={form.homeCityName} onChange={(e) => handleChange('homeCityName', e.target.value)}>
                <option value="">— Select City —</option>
                {appState.gameConfig.cities.map((c, i) => (
                  <option key={i} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row">
            <label>Portrait Image (optional)</label>
            <div className="sprite-map-picker">
              {form.portraitImage ? (
                <span className="sprite-map-ref">
                  {form.portraitImage}
                  <button className="dynamic-list-remove" onClick={() => setForm((p) => ({ ...p, portraitImage: '' }))}>×</button>
                </span>
              ) : (
                <button className="btn" onClick={handlePortraitBrowse}>Browse...</button>
              )}
            </div>
          </div>

          <div className="form-row">
            <label>Sprite Map (optional)</label>
            <div className="sprite-map-picker">
              {spriteMap ? (
                <span className="sprite-map-ref">
                  {spriteMap.fileName}
                  <button className="dynamic-list-remove" onClick={() => setSpriteMap(undefined)} title="Remove sprite map">×</button>
                </span>
              ) : (
                <button className="btn" onClick={handleSpriteMapBrowse}>Browse...</button>
              )}
            </div>
          </div>

          <h4 className="bonus-heading">📊 Stats</h4>
          <div className="bonus-grid">
            {NPC_STAT_FIELDS.map((field) => (
              <div key={field} className="bonus-field">
                <label>
                  {STAT_LABELS[field]}
                  <input
                    type="number"
                    value={form[field]}
                    onChange={(e) => handleStatChange(field, e.target.value)}
                    placeholder="0"
                    min={0}
                  />
                </label>
              </div>
            ))}
          </div>

          <h4 className="bonus-heading">🎒 Inventory</h4>
          <div className="dynamic-list-items">
            {form.inventory.map((itemId, i) => (
              <div key={i} className="dynamic-list-item">
                <span>{itemId}</span>
                <button className="dynamic-list-remove" onClick={() => handleRemoveInventoryItem(i)}>×</button>
              </div>
            ))}
          </div>
          <div className="dynamic-list-add">
            {allItemIds.length > 0 ? (
              <select
                value={inventoryInput}
                onChange={(e) => { setInventoryInput(e.target.value); if (e.target.value) handleAddInventoryItem(e.target.value); }}
                className="inventory-select"
              >
                <option value="">— Add item —</option>
                {allItemIds.filter((id) => !form.inventory.includes(id)).map((id) => (
                  <option key={id} value={id}>{id}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={inventoryInput}
                onChange={(e) => setInventoryInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddInventoryItem(inventoryInput); } }}
                placeholder="Type item ID..."
              />
            )}
            <button className="btn" onClick={() => handleAddInventoryItem(inventoryInput)} disabled={!inventoryInput.trim()}>+</button>
          </div>
          <p className="hint" style={{ marginTop: '4px' }}>
            {allItemIds.length > 0 ? 'Select from defined items or type an ID manually.' : 'Open sprite map tabs to see item IDs here.'}
          </p>
        </div>

        <div className="modal-actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save NPC</button>
        </div>
      </div>
    </div>
  );
}
