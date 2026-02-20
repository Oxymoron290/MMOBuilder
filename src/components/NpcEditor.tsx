import React, { useState, useEffect } from 'react';
import { useApp } from '../context/ProjectContext';
import { NpcDef, NPC_STAT_FIELDS } from '../types';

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
  npcIndex: number;
}

export function NpcEditor({ npcIndex }: NpcEditorProps) {
  const { appState, appDispatch } = useApp();
  const npc = appState.gameConfig.npcs[npcIndex];
  const [form, setForm] = useState<NpcDef>(npc ? { ...npc, inventory: [...npc.inventory] } : {
    name: '', homeCityName: '', inventory: [],
    level: '', agility: '', strength: '', dexterity: '',
    intelligence: '', wisdom: '', constitution: '', charisma: '',
  });
  const [inventoryInput, setInventoryInput] = useState('');

  useEffect(() => {
    if (npc) setForm({ ...npc, inventory: [...npc.inventory] });
  }, [npcIndex]);

  if (!npc) return <div className="game-config-container"><p className="placeholder-text">NPC not found.</p></div>;

  // Collect all item IDs from all open sprite map projects
  const allItemIds: string[] = [];
  for (const tab of appState.tabs) {
    for (const item of tab.projectState.project.items) {
      if (item.id && !allItemIds.includes(item.id)) {
        allItemIds.push(item.id);
      }
    }
  }

  const handleChange = (field: keyof NpcDef, value: string | number | '') => {
    setForm((prev) => ({ ...prev, [field]: value }));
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
    const npcs = [...appState.gameConfig.npcs];
    npcs[npcIndex] = { ...form };
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { npcs } });
  };

  return (
    <div className="game-config-container">
      <div className="game-config-editor">
        <h3>👤 NPC Editor</h3>

        <div className="config-form">
          <div className="form-row">
            <label>
              Name
              <input type="text" value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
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

          <div className="config-section">
            <h4>📊 Stats</h4>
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
          </div>

          <div className="config-section">
            <div className="config-section-header">
              <h4>🎒 Inventory</h4>
            </div>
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
        </div>

        <div className="editor-actions">
          <button className="btn btn-primary" onClick={handleSave}>💾 Save NPC</button>
        </div>
      </div>
    </div>
  );
}
