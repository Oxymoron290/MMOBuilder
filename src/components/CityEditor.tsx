import React, { useState, useEffect } from 'react';
import { useApp } from '../context/ProjectContext';
import { CityDef, LocationDef, LOCATION_TYPES } from '../types';

interface CityEditorProps {
  cityIndex: number;
}

export function CityEditor({ cityIndex }: CityEditorProps) {
  const { appState, appDispatch } = useApp();
  const city = appState.gameConfig.cities[cityIndex];
  const [form, setForm] = useState<CityDef>(city ? { ...city, locations: city.locations.map((l) => ({ ...l })) } : { name: '', bannerImage: '', locations: [] });

  useEffect(() => {
    if (city) setForm({ ...city, locations: city.locations.map((l) => ({ ...l })) });
  }, [cityIndex]);

  if (!city) return <div className="game-config-container"><p className="placeholder-text">City not found.</p></div>;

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

  const handleLocationChange = (i: number, field: keyof LocationDef, value: string) => {
    const locs = [...form.locations];
    locs[i] = { ...locs[i], [field]: value };
    setForm((prev) => ({ ...prev, locations: locs }));
  };

  const handleAddLocation = () => {
    setForm((prev) => ({ ...prev, locations: [...prev.locations, { name: '', type: 'store', npcId: '' }] }));
  };

  const handleRemoveLocation = (i: number) => {
    setForm((prev) => ({ ...prev, locations: prev.locations.filter((_, idx) => idx !== i) }));
  };

  const handleSave = () => {
    if (!form.name.trim()) { alert('City name is required.'); return; }
    const cities = [...appState.gameConfig.cities];
    cities[cityIndex] = { ...form, locations: form.locations.filter((l) => l.name.trim()) };
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { cities } });
    // Update tab label
    const tabId = `city-${cityIndex}`;
    const tab = appState.tabs.find((t) => t.id === tabId);
    if (tab) {
      const tabs = appState.tabs.map((t) => t.id === tabId ? { ...t, label: `🏙️ ${form.name}` } : t);
      // We dispatch via UPDATE_GAME_CONFIG which already sets dirty; update tabs through a workaround
      // Actually tabs are in appState but we can't set them directly. The label will update on next open.
    }
  };

  return (
    <div className="game-config-container">
      <div className="game-config-editor">
        <h3>🏙️ City Editor</h3>

        <div className="config-form">
          <div className="form-row">
            <label>
              City Name
              <input type="text" value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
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

          <div className="config-section">
            <div className="config-section-header">
              <h4>📍 Locations</h4>
              <button className="btn" onClick={handleAddLocation}>+ Add Location</button>
            </div>
            {form.locations.length === 0 && <p className="placeholder-text">No locations yet.</p>}
            {form.locations.map((loc, i) => (
              <div key={i} className="location-row">
                <input
                  type="text"
                  value={loc.name}
                  onChange={(e) => handleLocationChange(i, 'name', e.target.value)}
                  placeholder="Location name"
                  className="location-name-input"
                />
                <select
                  value={loc.type}
                  onChange={(e) => handleLocationChange(i, 'type', e.target.value)}
                  className="config-list-select"
                >
                  {LOCATION_TYPES.map((t) => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
                <select
                  value={loc.npcId}
                  onChange={(e) => handleLocationChange(i, 'npcId', e.target.value)}
                  className="config-list-select"
                >
                  <option value="">— NPC —</option>
                  {appState.gameConfig.npcs.map((npc, ni) => (
                    <option key={ni} value={npc.name}>{npc.name}</option>
                  ))}
                </select>
                <button className="btn btn-danger" onClick={() => handleRemoveLocation(i)}>✕</button>
              </div>
            ))}
          </div>
        </div>

        <div className="editor-actions">
          <button className="btn btn-primary" onClick={handleSave}>💾 Save City</button>
        </div>
      </div>
    </div>
  );
}
