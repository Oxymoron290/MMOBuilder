import React, { useState, useEffect } from 'react';
import { useProject, createDefaultItem } from '../context/ProjectContext';
import { ItemDefinition } from '../types';

const ITEM_FIELDS: { key: keyof ItemDefinition; label: string; type: 'text' | 'number' }[] = [
  { key: 'id', label: 'ID', type: 'text' },
  { key: 'name', label: 'Name', type: 'text' },
  { key: 'type', label: 'Type', type: 'text' },
  { key: 'race', label: 'Race', type: 'text' },
  { key: 'iclass', label: 'Class', type: 'text' },
  { key: 'cost', label: 'Cost', type: 'text' },
  { key: 'effect', label: 'Effect', type: 'text' },
  { key: 'agil_req', label: 'Agility Req', type: 'text' },
  { key: 'str_req', label: 'Strength Req', type: 'text' },
  { key: 'dex_req', label: 'Dexterity Req', type: 'text' },
  { key: 'int_req', label: 'Intelligence Req', type: 'text' },
  { key: 'wis_req', label: 'Wisdom Req', type: 'text' },
  { key: 'con_req', label: 'Constitution Req', type: 'text' },
  { key: 'cha_req', label: 'Charisma Req', type: 'text' },
  { key: 'lvl_req', label: 'Level Req', type: 'text' },
  { key: 'socket_count', label: 'Socket Count', type: 'text' },
];

export function ItemEditor() {
  const { state, dispatch } = useProject();
  const { project, selectedFrameIndex } = state;

  const existingItem = selectedFrameIndex !== null
    ? project.items.find((i) => i.frameIndex === selectedFrameIndex)
    : undefined;

  const [formData, setFormData] = useState<ItemDefinition>(
    existingItem || createDefaultItem(project.id, selectedFrameIndex ?? 0)
  );

  // Sync form when selected frame or existing item changes
  useEffect(() => {
    if (selectedFrameIndex === null) return;
    const item = project.items.find((i) => i.frameIndex === selectedFrameIndex);
    setFormData(item || createDefaultItem(project.id, selectedFrameIndex));
  }, [selectedFrameIndex, project.items, project.id]);

  if (selectedFrameIndex === null) {
    return (
      <div className="item-editor">
        <h3>Item Editor</h3>
        <p className="placeholder-text">Select a frame to edit its attributes.</p>
      </div>
    );
  }

  const handleChange = (key: keyof ItemDefinition, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    dispatch({ type: 'UPDATE_ITEM', item: { ...formData, atlas: project.id, frameIndex: selectedFrameIndex } });
  };

  const handleRemove = () => {
    dispatch({ type: 'REMOVE_ITEM', frameIndex: selectedFrameIndex });
  };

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
        {ITEM_FIELDS.map(({ key, label, type }) => (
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
      <div className="editor-actions">
        <button onClick={handleSave} className="btn btn-primary">
          Save Item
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
