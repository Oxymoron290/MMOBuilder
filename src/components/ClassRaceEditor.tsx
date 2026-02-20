import React, { useState } from 'react';
import { ClassDef, RaceDef, BONUS_FIELDS, Bonuses, SpriteMapRef } from '../types';

const BONUS_LABELS: Record<string, string> = {
  gold: 'Gold %',
  crit: 'Crit %',
  attack_sword: 'Attack (Sword) %',
  attack_axe: 'Attack (Axe) %',
  attack_mace: 'Attack (Mace) %',
  attack_bow: 'Attack (Bow) %',
  range: 'Range %',
  hp: 'HP %',
  defence_light: 'Defence (Light) %',
  defence_heavy: 'Defence (Heavy) %',
  loot_finding: 'Loot Finding %',
  energy_cost: 'Energy Cost %',
  healing_cost: 'Healing Cost %',
  experience: 'Experience %',
  bartering: 'Bartering %',
};

interface ClassRaceEditorProps {
  mode: 'class' | 'race';
  initial: ClassDef | RaceDef;
  onSave: (data: ClassDef | RaceDef) => void;
  onCancel: () => void;
}

export function ClassRaceEditor({ mode, initial, onSave, onCancel }: ClassRaceEditorProps) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [bonuses, setBonuses] = useState<Bonuses>({ ...initial.bonuses });
  const [spriteMap, setSpriteMap] = useState<SpriteMapRef | undefined>(
    mode === 'class' ? (initial as ClassDef).spriteMap : undefined
  );

  const handleBonusChange = (field: string, value: string) => {
    const updated = { ...bonuses };
    if (value === '' || value === '-') {
      delete updated[field as keyof Bonuses];
    } else {
      updated[field as keyof Bonuses] = Number(value);
    }
    setBonuses(updated);
  };

  const handleSpriteMapBrowse = async () => {
    const filePath = await window.electronAPI.openFileDialog([
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
    ]);
    if (!filePath) return;
    const fileName = filePath.replace(/\\/g, '/').split('/').pop() || '';
    const baseName = fileName.replace(/\.[^.]+$/, '');
    setSpriteMap({
      name: baseName,
      fileName,
      category: 'weapon',
      jsonFileName: `${baseName}.json`,
    });
  };

  const handleSave = () => {
    if (!name.trim()) {
      alert(`${mode === 'class' ? 'Class' : 'Race'} name is required.`);
      return;
    }
    // Clean empty bonuses
    const cleanBonuses: Bonuses = {};
    for (const [k, v] of Object.entries(bonuses)) {
      if (v !== undefined && v !== 0 && !isNaN(v)) {
        cleanBonuses[k as keyof Bonuses] = v;
      }
    }
    if (mode === 'class') {
      const classDef: ClassDef = {
        name: name.trim(),
        description: description.trim(),
        bonuses: cleanBonuses,
      };
      if (spriteMap) classDef.spriteMap = spriteMap;
      onSave(classDef);
    } else {
      onSave({
        name: name.trim(),
        description: description.trim(),
        bonuses: cleanBonuses,
      } as RaceDef);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal-content modal-large">
        <h3>{mode === 'class' ? '🛡️ Edit Class' : '👤 Edit Race'}</h3>

        <div className="modal-body">
          <div className="form-row">
            <label>
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={mode === 'class' ? 'e.g. Warrior' : 'e.g. Human'}
                autoFocus
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={`Describe this ${mode}...`}
                rows={3}
              />
            </label>
          </div>

          {mode === 'class' && (
            <div className="form-row">
              <label>Sprite Map (optional)</label>
              <div className="sprite-map-picker">
                {spriteMap ? (
                  <span className="sprite-map-ref">
                    {spriteMap.fileName}
                    <button
                      className="dynamic-list-remove"
                      onClick={() => setSpriteMap(undefined)}
                      title="Remove sprite map"
                    >
                      ×
                    </button>
                  </span>
                ) : (
                  <button className="btn" onClick={handleSpriteMapBrowse}>Browse...</button>
                )}
              </div>
            </div>
          )}

          <h4 className="bonus-heading">Bonus Percentages</h4>
          <div className="bonus-grid">
            {BONUS_FIELDS.map((field) => (
              <div key={field} className="bonus-field">
                <label>
                  {BONUS_LABELS[field]}
                  <input
                    type="number"
                    value={bonuses[field] ?? ''}
                    onChange={(e) => handleBonusChange(field, e.target.value)}
                    placeholder="0"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save {mode === 'class' ? 'Class' : 'Race'}
          </button>
        </div>
      </div>
    </div>
  );
}
