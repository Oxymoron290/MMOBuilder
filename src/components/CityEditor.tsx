import React, { useState } from 'react';
import { useApp } from '../context/ProjectContext';
import { CityDef, DistrictDef, LocationDef, LOCATION_TYPES } from '../types';

interface CityEditorProps {
  initial: CityDef;
  onSave: (city: CityDef) => void;
  onCancel: () => void;
}

export function CityEditor({ initial, onSave, onCancel }: CityEditorProps) {
  const { appState } = useApp();
  const [form, setForm] = useState<CityDef>({
    ...initial,
    description: initial.description || '',
    ancestralRaces: [...(initial.ancestralRaces || [])],
    districts: (initial.districts || []).map((d) => ({ ...d, locations: d.locations.map((l) => ({ ...l })) })),
  });

  const handleChange = (field: keyof CityDef, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleBannerBrowse = async () => {
    const configDir = appState.gameConfigPath?.replace(/\\/g, '/').replace(/\/[^/]+$/, '');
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
    setForm((prev) => ({ ...prev, bannerImage: fileName }));
  };

  // ── District handlers ──
  const handleAddDistrict = () => {
    setForm((prev) => ({ ...prev, districts: [...prev.districts, { name: '', locations: [] }] }));
  };

  const handleDistrictNameChange = (di: number, value: string) => {
    const districts = prev(form.districts);
    districts[di] = { ...districts[di], name: value };
    setForm((p) => ({ ...p, districts }));
  };

  const handleRemoveDistrict = (di: number) => {
    setForm((prev) => ({ ...prev, districts: prev.districts.filter((_, i) => i !== di) }));
  };

  // ── Location handlers ──
  const handleAddLocation = (di: number) => {
    const districts = deepCopy(form.districts);
    districts[di].locations.push({ name: '', type: 'store', npcId: '' });
    setForm((p) => ({ ...p, districts }));
  };

  const handleLocationChange = (di: number, li: number, field: keyof LocationDef, value: string) => {
    const districts = deepCopy(form.districts);
    districts[di].locations[li] = { ...districts[di].locations[li], [field]: value };
    setForm((p) => ({ ...p, districts }));
  };

  const handleRemoveLocation = (di: number, li: number) => {
    const districts = deepCopy(form.districts);
    districts[di].locations.splice(li, 1);
    setForm((p) => ({ ...p, districts }));
  };

  const handleSave = () => {
    if (!form.name.trim()) { alert('City name is required.'); return; }
    const cleaned: CityDef = {
      ...form,
      districts: form.districts
        .filter((d) => d.name.trim())
        .map((d) => ({ ...d, locations: d.locations.filter((l) => l.name.trim()) })),
    };
    onSave(cleaned);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal-content modal-large">
        <h3>🏙️ Edit City</h3>

        <div className="modal-body">
          <div className="form-row">
            <label>
              City Name
              <input type="text" value={form.name} onChange={(e) => handleChange('name', e.target.value)} autoFocus />
            </label>
          </div>

          <div className="form-row">
            <label>Banner Image</label>
            <div className="sprite-map-picker">
              {form.bannerImage ? (
                <span className="sprite-map-ref">
                  {form.bannerImage}
                  <button className="dynamic-list-remove" onClick={() => setForm((p) => ({ ...p, bannerImage: '' }))}>×</button>
                </span>
              ) : (
                <button className="btn" onClick={handleBannerBrowse}>Browse...</button>
              )}
            </div>
          </div>

          <div className="form-row">
            <label>
              Description
              <textarea
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Describe this city..."
                rows={3}
              />
            </label>
          </div>

          <div className="form-row">
            <label>Ancestral Races</label>
            <div className="dynamic-list-items">
              {form.ancestralRaces.map((race, i) => (
                <div key={i} className="dynamic-list-item">
                  <span>{race}</span>
                  <button className="dynamic-list-remove" onClick={() => setForm((p) => ({ ...p, ancestralRaces: p.ancestralRaces.filter((_, idx) => idx !== i) }))}>×</button>
                </div>
              ))}
            </div>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value && !form.ancestralRaces.includes(e.target.value)) {
                  setForm((p) => ({ ...p, ancestralRaces: [...p.ancestralRaces, e.target.value] }));
                }
              }}
              className="config-list-select"
              style={{ marginTop: '4px' }}
            >
              <option value="">— Add race —</option>
              {appState.gameConfig.races.filter((r) => !form.ancestralRaces.includes(r.name)).map((r, i) => (
                <option key={i} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>

          <div className="config-section" style={{ borderTop: 'none', marginTop: '8px', paddingTop: 0 }}>
            <div className="config-section-header">
              <h4>🏘️ Districts</h4>
              <button className="btn" onClick={handleAddDistrict}>+ Add District</button>
            </div>
            {form.districts.length === 0 && <p className="placeholder-text">No districts yet.</p>}
            {form.districts.map((district, di) => (
              <div key={di} className="district-block">
                <div className="district-header">
                  <input
                    type="text"
                    value={district.name}
                    onChange={(e) => handleDistrictNameChange(di, e.target.value)}
                    placeholder="District name"
                    className="district-name-input"
                  />
                  <button className="btn" onClick={() => handleAddLocation(di)}>+ Location</button>
                  <button className="btn btn-danger" onClick={() => handleRemoveDistrict(di)}>✕</button>
                </div>
                {district.locations.length === 0 && <p className="placeholder-text" style={{ marginLeft: '16px' }}>No locations in this district.</p>}
                {district.locations.map((loc, li) => (
                  <div key={li} className="location-row" style={{ marginLeft: '16px' }}>
                    <input
                      type="text"
                      value={loc.name}
                      onChange={(e) => handleLocationChange(di, li, 'name', e.target.value)}
                      placeholder="Location name"
                      className="location-name-input"
                    />
                    <select
                      value={loc.type}
                      onChange={(e) => handleLocationChange(di, li, 'type', e.target.value)}
                      className="config-list-select"
                    >
                      {LOCATION_TYPES.map((t) => (
                        <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                      ))}
                    </select>
                    <select
                      value={loc.npcId}
                      onChange={(e) => handleLocationChange(di, li, 'npcId', e.target.value)}
                      className="config-list-select"
                    >
                      <option value="">— NPC —</option>
                      {appState.gameConfig.npcs.map((npc, ni) => (
                        <option key={ni} value={npc.name}>{npc.name}</option>
                      ))}
                    </select>
                    <button className="btn btn-danger" onClick={() => handleRemoveLocation(di, li)}>✕</button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save City</button>
        </div>
      </div>
    </div>
  );
}

function deepCopy(districts: DistrictDef[]): DistrictDef[] {
  return districts.map((d) => ({ ...d, locations: d.locations.map((l) => ({ ...l })) }));
}

function prev(districts: DistrictDef[]): DistrictDef[] {
  return deepCopy(districts);
}
