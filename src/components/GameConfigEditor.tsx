import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/ProjectContext';
import {
  GameConfig, createDefaultGameConfig, createDefaultClassDef, createDefaultRaceDef,
  createDefaultCityDef, createDefaultNpcDef,
  ClassDef, RaceDef, SpriteMapRef, SpriteMapProject, ItemDefinition, CityDef, NpcDef,
} from '../types';
import { ClassRaceEditor } from './ClassRaceEditor';
import { CityEditor } from './CityEditor';
import { NpcEditor } from './NpcEditor';

export function GameConfigEditor() {
  const { appState, appDispatch } = useApp();
  const { gameConfig, gameConfigPath, gameConfigDirty } = appState;
  const [saveStatus, setSaveStatus] = useState('');
  const [editingClass, setEditingClass] = useState<{ index: number; data: ClassDef } | null>(null);
  const [editingRace, setEditingRace] = useState<{ index: number; data: RaceDef } | null>(null);
  const [editingCity, setEditingCity] = useState<{ index: number; data: CityDef } | null>(null);
  const [editingNpc, setEditingNpc] = useState<{ index: number; data: NpcDef } | null>(null);

  const handleChange = (field: keyof GameConfig, value: string | number | '') => {
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { [field]: value } });
  };

  const getConfigDir = (): string | null => {
    if (!gameConfigPath) return null;
    return gameConfigPath.replace(/\\/g, '/').replace(/\/[^/]+$/, '');
  };

  // ── Classes ──
  const handleAddClass = () => {
    setEditingClass({ index: -1, data: createDefaultClassDef() });
  };

  const handleEditClass = (index: number) => {
    setEditingClass({ index, data: { ...gameConfig.classes[index], bonuses: { ...gameConfig.classes[index].bonuses } } });
  };

  const handleSaveClass = (data: ClassDef | RaceDef) => {
    if (!editingClass) return;
    const classes = [...gameConfig.classes];
    if (editingClass.index === -1) {
      classes.push(data as ClassDef);
    } else {
      classes[editingClass.index] = data as ClassDef;
    }
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { classes } });
    setEditingClass(null);
  };

  const handleRemoveClass = (index: number) => {
    const cls = gameConfig.classes[index];
    if (!confirm(`Remove class "${cls.name}"?`)) return;
    const classes = gameConfig.classes.filter((_, i) => i !== index);
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { classes } });
  };

  // ── Races ──
  const handleAddRace = () => {
    setEditingRace({ index: -1, data: createDefaultRaceDef() });
  };

  const handleEditRace = (index: number) => {
    setEditingRace({ index, data: { ...gameConfig.races[index], bonuses: { ...gameConfig.races[index].bonuses } } });
  };

  const handleSaveRace = (data: ClassDef | RaceDef) => {
    if (!editingRace) return;
    const races = [...gameConfig.races];
    if (editingRace.index === -1) {
      races.push(data as RaceDef);
    } else {
      races[editingRace.index] = data as RaceDef;
    }
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { races } });
    setEditingRace(null);
  };

  const handleRemoveRace = (index: number) => {
    const race = gameConfig.races[index];
    if (!confirm(`Remove race "${race.name}"?`)) return;
    const races = gameConfig.races.filter((_, i) => i !== index);
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { races } });
  };

  // ── Cities ──
  const handleAddCity = () => {
    setEditingCity({ index: -1, data: createDefaultCityDef() });
  };

  const handleEditCity = (index: number) => {
    const city = gameConfig.cities[index];
    setEditingCity({ index, data: { ...city, districts: city.districts.map((d) => ({ ...d, locations: d.locations.map((l) => ({ ...l })) })) } });
  };

  const handleSaveCity = (data: CityDef) => {
    if (!editingCity) return;
    const cities = [...gameConfig.cities];
    if (editingCity.index === -1) {
      cities.push(data);
    } else {
      cities[editingCity.index] = data;
    }
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { cities } });
    setEditingCity(null);
  };

  const handleRemoveCity = (index: number) => {
    const city = gameConfig.cities[index];
    if (!confirm(`Remove city "${city.name}"?`)) return;
    const cities = gameConfig.cities.filter((_, i) => i !== index);
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { cities } });
  };

  // ── NPCs ──
  const handleAddNpc = () => {
    setEditingNpc({ index: -1, data: createDefaultNpcDef() });
  };

  const handleEditNpc = (index: number) => {
    const npc = gameConfig.npcs[index];
    setEditingNpc({ index, data: { ...npc, inventory: [...npc.inventory] } });
  };

  const handleSaveNpc = (data: NpcDef) => {
    if (!editingNpc) return;
    const npcs = [...gameConfig.npcs];
    if (editingNpc.index === -1) {
      npcs.push(data);
    } else {
      npcs[editingNpc.index] = data;
    }
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { npcs } });
    setEditingNpc(null);
  };

  const handleRemoveNpc = (index: number) => {
    const npc = gameConfig.npcs[index];
    if (!confirm(`Remove NPC "${npc.name}"?`)) return;
    const npcs = gameConfig.npcs.filter((_, i) => i !== index);
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { npcs } });
  };

  // ── Sprite Maps ──
  const handleAddSpriteMap = async () => {
    const configDir = getConfigDir();
    if (!configDir) {
      alert('Please save the game config file first so sprite maps can be stored alongside it.');
      return;
    }
    const filePath = await window.electronAPI.openFileDialog([
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg'] },
    ]);
    if (!filePath) return;

    const fileName = filePath.replace(/\\/g, '/').split('/').pop() || '';
    const baseName = fileName.replace(/\.[^.]+$/, '');
    const destPath = `${configDir}/${fileName}`;

    // Copy PNG to config dir if not already there
    const normalSrc = filePath.replace(/\\/g, '/');
    if (normalSrc !== destPath) {
      try {
        await window.electronAPI.copyFile(filePath, destPath.replace(/\//g, '\\'));
      } catch {
        alert('Failed to copy sprite map image.');
        return;
      }
    }

    const ref: SpriteMapRef = {
      name: baseName,
      fileName,
      category: 'weapon',
      configFile: `${baseName}.json`,
    };
    const inventoryItems = [...gameConfig.inventoryItems, ref];
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { inventoryItems } });
  };

  const handleRemoveSpriteMap = (index: number) => {
    const map = gameConfig.inventoryItems[index];
    if (!confirm(`Remove sprite map "${map.name}"?`)) return;
    const inventoryItems = gameConfig.inventoryItems.filter((_, i) => i !== index);
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { inventoryItems } });
  };

  const handleChangeSpriteMapCategory = (index: number, category: 'weapon' | 'armor') => {
    const inventoryItems = [...gameConfig.inventoryItems];
    inventoryItems[index] = { ...inventoryItems[index], category };
    appDispatch({ type: 'UPDATE_GAME_CONFIG', updates: { inventoryItems } });
  };

  const handleOpenSpriteMap = async (ref: SpriteMapRef) => {
    const configDir = getConfigDir();
    if (!configDir) return;

    const imgPath = `${configDir}/${ref.fileName}`.replace(/\//g, '\\');
    const jsonPath = `${configDir}/${ref.configFile}`.replace(/\//g, '\\');

    let imageDataUrl = '';
    try {
      imageDataUrl = await window.electronAPI.readImageAsDataUrl(imgPath);
    } catch {
      alert(`Could not load image: ${ref.fileName}`);
      return;
    }

    let loadedProject: SpriteMapProject = {
      id: ref.name,
      image: imgPath,
      frameWidth: 64,
      frameHeight: 64,
      columns: 10,
      collectionName: 'items',
      category: ref.category,
      items: [],
    };

    try {
      const exists = await window.electronAPI.fileExists(jsonPath);
      if (exists) {
        const content = await window.electronAPI.readFile(jsonPath);
        const data = JSON.parse(content);
        let items: ItemDefinition[] = [];
        const knownKeys = new Set(['id', 'image', 'frameWidth', 'frameHeight', 'columns', 'category']);
        for (const key of Object.keys(data)) {
          if (!knownKeys.has(key) && Array.isArray(data[key])) {
            items = data[key];
            break;
          }
        }
        loadedProject = {
          ...loadedProject,
          id: data.id || ref.name,
          frameWidth: data.frameWidth || 64,
          frameHeight: data.frameHeight || 64,
          columns: data.columns || 10,
          category: data.category || ref.category,
          items,
        };
      }
    } catch {
      // No JSON yet — open with defaults
    }

    // Auto-calculate columns
    const img = new Image();
    img.onload = () => {
      const cols = Math.floor(img.width / loadedProject.frameWidth);
      if (cols > 0) {
        loadedProject.columns = cols;
      }
      appDispatch({
        type: 'OPEN_SPRITE_MAP_TAB',
        project: loadedProject,
        imageDataUrl,
        imagePath: imgPath,
        jsonPath,
      });
    };
    img.src = imageDataUrl;
  };

  // ── Build export JSON ──
  const buildExportJson = useCallback((): string => {
    const output: Record<string, unknown> = {};
    const config = gameConfig;
    if (config.worldName) output.worldName = config.worldName;
    if (config.currencyName) output.currencyName = config.currencyName;
    if (config.startingGold !== '' && config.startingGold !== null) output.startingGold = config.startingGold;
    if (config.levelCap !== '' && config.levelCap !== null) output.levelCap = config.levelCap;
    if (config.statCap !== '' && config.statCap !== null) output.statCap = config.statCap;
    if (config.classes.length > 0) {
      output.classes = config.classes.map((c) => {
        const cls: Record<string, unknown> = { name: c.name };
        if (c.description) cls.description = c.description;
        if (c.spriteMap) cls.spriteMap = c.spriteMap;
        if (Object.keys(c.bonuses).length > 0) cls.bonuses = c.bonuses;
        return cls;
      });
    }
    if (config.races.length > 0) {
      output.races = config.races.map((r) => {
        const race: Record<string, unknown> = { name: r.name };
        if (r.description) race.description = r.description;
        if (Object.keys(r.bonuses).length > 0) race.bonuses = r.bonuses;
        return race;
      });
    }
    if (config.inventoryItems.length > 0) output.inventoryItems = config.inventoryItems;
    if (config.cities.length > 0) {
      output.cities = config.cities.map((c) => {
        const city: Record<string, unknown> = { name: c.name };
        if (c.description) city.description = c.description;
        if (c.bannerImage) city.bannerImage = c.bannerImage;
        if (c.ancestralRaces && c.ancestralRaces.length > 0) city.ancestralRaces = c.ancestralRaces;
        if (c.districts.length > 0) city.districts = c.districts.map((d) => {
          const district: Record<string, unknown> = { name: d.name };
          if (d.locations.length > 0) district.locations = d.locations.map((l) => {
            const loc: Record<string, unknown> = { name: l.name, type: l.type };
            if (l.npcId) loc.npcId = l.npcId;
            return loc;
          });
          return district;
        });
        return city;
      });
    }
    if (config.npcs.length > 0) {
      output.npcs = config.npcs.map((n) => {
        const npc: Record<string, unknown> = { name: n.name };
        if (n.description) npc.description = n.description;
        if (n.race) npc.race = n.race;
        if (n.class) npc.class = n.class;
        if (n.homeCityName) npc.homeCityName = n.homeCityName;
        if (n.portraitImage) npc.portraitImage = n.portraitImage;
        if (n.spriteMap) npc.spriteMap = n.spriteMap;
        if (n.inventory.length > 0) npc.inventory = n.inventory;
        for (const k of ['level', 'agility', 'strength', 'dexterity', 'intelligence', 'wisdom', 'constitution', 'charisma'] as const) {
          if (n[k] !== '' && n[k] !== null && n[k] !== undefined) npc[k] = n[k];
        }
        return npc;
      });
    }
    return JSON.stringify(output, null, 2);
  }, [gameConfig]);

  // ── Save handler ──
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

  // ── Open handler ──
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
        classes: Array.isArray(data.classes)
          ? data.classes.map((c: Record<string, unknown>) => ({
              name: (c.name as string) || '',
              description: (c.description as string) || '',
              spriteMap: c.spriteMap as SpriteMapRef | undefined,
              bonuses: (c.bonuses as Record<string, number>) || {},
            }))
          : [],
        races: Array.isArray(data.races)
          ? data.races.map((r: Record<string, unknown>) => ({
              name: (r.name as string) || '',
              description: (r.description as string) || '',
              bonuses: (r.bonuses as Record<string, number>) || {},
            }))
          : [],
        inventoryItems: Array.isArray(data.inventoryItems) ? data.inventoryItems : [],
        cities: Array.isArray(data.cities)
          ? data.cities.map((c: Record<string, unknown>) => ({
              name: (c.name as string) || '',
              description: (c.description as string) || '',
              bannerImage: (c.bannerImage as string) || '',
              ancestralRaces: Array.isArray(c.ancestralRaces) ? c.ancestralRaces as string[] : [],
              districts: Array.isArray(c.districts) ? (c.districts as Record<string, unknown>[]).map((d) => ({
                name: (d.name as string) || '',
                locations: Array.isArray(d.locations) ? (d.locations as Record<string, unknown>[]).map((l) => ({
                  name: (l.name as string) || '',
                  type: (l.type as string) || 'store',
                  npcId: (l.npcId as string) || '',
                })) : [],
              })) : [],
            }))
          : [],
        npcs: Array.isArray(data.npcs)
          ? data.npcs.map((n: Record<string, unknown>) => ({
              name: (n.name as string) || '',
              description: (n.description as string) || '',
              race: (n.race as string) || '',
              class: (n.class as string) || '',
              homeCityName: (n.homeCityName as string) || '',
              portraitImage: (n.portraitImage as string) || '',
              spriteMap: n.spriteMap || undefined,
              inventory: Array.isArray(n.inventory) ? n.inventory : [],
              level: n.level ?? '',
              agility: n.agility ?? '',
              strength: n.strength ?? '',
              dexterity: n.dexterity ?? '',
              intelligence: n.intelligence ?? '',
              wisdom: n.wisdom ?? '',
              constitution: n.constitution ?? '',
              charisma: n.charisma ?? '',
            }))
          : [],
      };
      appDispatch({ type: 'SET_GAME_CONFIG', config });
      appDispatch({ type: 'SET_GAME_CONFIG_PATH', path: filePath });
    } catch {
      alert('Failed to load game config file.');
    }
  };

  // ── New handler ──
  const handleNew = () => {
    if (gameConfigDirty) {
      const confirmed = confirm('Discard unsaved game config changes?');
      if (!confirmed) return;
    }
    appDispatch({ type: 'SET_GAME_CONFIG', config: createDefaultGameConfig() });
    appDispatch({ type: 'SET_GAME_CONFIG_PATH', path: null });
  };

  // ── Ctrl+S ──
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

      <div className="config-grid">
        <div className="config-column">
          {/* ── World Settings ── */}
          <div className="config-section">
            <h4>🌍 World Settings</h4>
            <div className="form-row">
              <label>
                World Name
                <input type="text" value={gameConfig.worldName} onChange={(e) => handleChange('worldName', e.target.value)} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Currency Name
                <input type="text" value={gameConfig.currencyName} onChange={(e) => handleChange('currencyName', e.target.value)} />
              </label>
            </div>
            <div className="form-row grid-params">
              <label>
                Starting Gold
                <input type="number" value={gameConfig.startingGold} onChange={(e) => handleChange('startingGold', e.target.value === '' ? '' : Number(e.target.value))} min={0} />
              </label>
              <label>
                Level Cap
                <input type="number" value={gameConfig.levelCap} onChange={(e) => handleChange('levelCap', e.target.value === '' ? '' : Number(e.target.value))} min={1} />
              </label>
              <label>
                Stat Cap
                <input type="number" value={gameConfig.statCap} onChange={(e) => handleChange('statCap', e.target.value === '' ? '' : Number(e.target.value))} min={1} />
              </label>
            </div>
          </div>

          {/* ── Inventory Items (Sprite Maps) ── */}
          <div className="config-section">
            <div className="config-section-header">
              <h4>🖼️ Inventory Items</h4>
              <button className="btn" onClick={handleAddSpriteMap}>+ Add</button>
            </div>
            {gameConfig.inventoryItems.length === 0 && (
              <p className="placeholder-text">No sprite maps added yet.</p>
            )}
            {gameConfig.inventoryItems.map((ref, i) => (
              <div key={i} className="config-list-item">
                <div className="config-list-item-info">
                  <span className="config-list-item-name">{ref.name}</span>
                  <span className="config-list-item-detail">{ref.fileName}</span>
                </div>
                <select
                  value={ref.category}
                  onChange={(e) => handleChangeSpriteMapCategory(i, e.target.value as 'weapon' | 'armor')}
                  className="config-list-select"
                >
                  <option value="weapon">Weapon</option>
                  <option value="armor">Armor</option>
                </select>
                <button className="btn" onClick={() => handleOpenSpriteMap(ref)}>Open</button>
                <button className="btn btn-danger" onClick={() => handleRemoveSpriteMap(i)}>✕</button>
              </div>
            ))}
          </div>
        </div>

        <div className="config-column">
          <div className="config-row-pair">
            {/* ── Classes ── */}
            <div className="config-section">
              <div className="config-section-header">
                <h4>🛡️ Classes</h4>
                <button className="btn" onClick={handleAddClass}>+ Add</button>
              </div>
              {gameConfig.classes.length === 0 && (
                <p className="placeholder-text">No classes defined yet.</p>
              )}
              {gameConfig.classes.map((cls, i) => (
                <div key={i} className="config-list-item">
                  <div className="config-list-item-info">
                    <span className="config-list-item-name">{cls.name}</span>
                    {cls.description && <span className="config-list-item-detail">{cls.description}</span>}
                  </div>
                  <button className="btn" onClick={() => handleEditClass(i)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleRemoveClass(i)}>✕</button>
                </div>
              ))}
            </div>

            {/* ── Races ── */}
            <div className="config-section">
              <div className="config-section-header">
                <h4>👤 Races</h4>
                <button className="btn" onClick={handleAddRace}>+ Add</button>
              </div>
              {gameConfig.races.length === 0 && (
                <p className="placeholder-text">No races defined yet.</p>
              )}
              {gameConfig.races.map((race, i) => (
                <div key={i} className="config-list-item">
                  <div className="config-list-item-info">
                    <span className="config-list-item-name">{race.name}</span>
                    {race.description && <span className="config-list-item-detail">{race.description}</span>}
                  </div>
                  <button className="btn" onClick={() => handleEditRace(i)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleRemoveRace(i)}>✕</button>
                </div>
              ))}
            </div>
          </div>

          <div className="config-row-pair">
            {/* ── Cities ── */}
            <div className="config-section">
              <div className="config-section-header">
                <h4>🏙️ Cities</h4>
                <button className="btn" onClick={handleAddCity}>+ Add</button>
              </div>
              {gameConfig.cities.length === 0 && (
                <p className="placeholder-text">No cities defined yet.</p>
              )}
              {gameConfig.cities.map((city, i) => (
                <div key={i} className="config-list-item">
                  <div className="config-list-item-info">
                    <span className="config-list-item-name">{city.name}</span>
                    <span className="config-list-item-detail">
                      {city.districts.length} district{city.districts.length !== 1 ? 's' : ''}
                      {city.ancestralRaces.length > 0 && ` · ${city.ancestralRaces.join(', ')}`}
                    </span>
                  </div>
                  <button className="btn" onClick={() => handleEditCity(i)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleRemoveCity(i)}>✕</button>
                </div>
              ))}
            </div>

            {/* ── NPCs ── */}
            <div className="config-section">
              <div className="config-section-header">
                <h4>👤 NPCs</h4>
                <button className="btn" onClick={handleAddNpc}>+ Add</button>
              </div>
              {gameConfig.npcs.length === 0 && (
                <p className="placeholder-text">No NPCs defined yet.</p>
              )}
              {gameConfig.npcs.map((npc, i) => (
                <div key={i} className="config-list-item">
                  <div className="config-list-item-info">
                    <span className="config-list-item-name">{npc.name}</span>
                    {npc.homeCityName && <span className="config-list-item-detail">{npc.homeCityName}</span>}
                  </div>
                  <button className="btn" onClick={() => handleEditNpc(i)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleRemoveNpc(i)}>✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {editingClass && (
        <ClassRaceEditor
          mode="class"
          initial={editingClass.data}
          onSave={handleSaveClass}
          onCancel={() => setEditingClass(null)}
        />
      )}
      {editingRace && (
        <ClassRaceEditor
          mode="race"
          initial={editingRace.data}
          onSave={handleSaveRace}
          onCancel={() => setEditingRace(null)}
        />
      )}
      {editingCity && (
        <CityEditor
          initial={editingCity.data}
          onSave={handleSaveCity}
          onCancel={() => setEditingCity(null)}
        />
      )}
      {editingNpc && (
        <NpcEditor
          initial={editingNpc.data}
          onSave={handleSaveNpc}
          onCancel={() => setEditingNpc(null)}
        />
      )}
    </div>
  );
}
