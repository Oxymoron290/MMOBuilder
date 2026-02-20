import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { SpriteMapProject, ItemDefinition, createDefaultItem, GameConfig, createDefaultGameConfig, SpriteMapRef, ClassDef, RaceDef, CityDef, NpcDef } from '../types';

// ── Per-tab project state (unchanged from before) ──

export interface ProjectState {
  project: SpriteMapProject;
  imageDataUrl: string | null;
  imagePath: string | null;
  savedFilePath: string | null;
  selectedFrameIndex: number | null;
  totalFrames: number;
  drafts: Record<number, ItemDefinition>;
}

export type ProjectAction =
  | { type: 'SET_IMAGE'; imageDataUrl: string; imagePath: string }
  | { type: 'SET_GRID_PARAMS'; frameWidth: number; frameHeight: number; columns: number }
  | { type: 'SET_PROJECT_ID'; id: string }
  | { type: 'SET_COLLECTION_NAME'; collectionName: string }
  | { type: 'SET_CATEGORY'; category: 'weapon' | 'armor' }
  | { type: 'SELECT_FRAME'; frameIndex: number | null }
  | { type: 'SET_TOTAL_FRAMES'; totalFrames: number }
  | { type: 'UPDATE_ITEM'; item: ItemDefinition }
  | { type: 'REMOVE_ITEM'; frameIndex: number }
  | { type: 'SAVE_DRAFT'; frameIndex: number; item: ItemDefinition }
  | { type: 'CLEAR_DRAFT'; frameIndex: number }
  | { type: 'COMMIT_DRAFTS' }
  | { type: 'SET_SAVED_FILE_PATH'; path: string }
  | { type: 'LOAD_PROJECT'; project: SpriteMapProject; imageDataUrl: string; imagePath: string }
  | { type: 'NEW_PROJECT' };

const defaultProject: SpriteMapProject = {
  id: '',
  image: '',
  frameWidth: 64,
  frameHeight: 64,
  columns: 10,
  collectionName: 'items',
  category: 'weapon',
  items: [],
};

const initialProjectState: ProjectState = {
  project: defaultProject,
  imageDataUrl: null,
  imagePath: null,
  savedFilePath: null,
  selectedFrameIndex: null,
  totalFrames: 0,
  drafts: {},
};

function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case 'SET_IMAGE':
      return {
        ...state,
        imageDataUrl: action.imageDataUrl,
        imagePath: action.imagePath,
        project: { ...state.project, image: action.imagePath },
      };
    case 'SET_GRID_PARAMS':
      return {
        ...state,
        project: {
          ...state.project,
          frameWidth: action.frameWidth,
          frameHeight: action.frameHeight,
          columns: action.columns,
        },
      };
    case 'SET_PROJECT_ID':
      return { ...state, project: { ...state.project, id: action.id } };
    case 'SET_COLLECTION_NAME':
      return { ...state, project: { ...state.project, collectionName: action.collectionName } };
    case 'SET_CATEGORY':
      return { ...state, project: { ...state.project, category: action.category } };
    case 'SELECT_FRAME':
      return { ...state, selectedFrameIndex: action.frameIndex };
    case 'SET_TOTAL_FRAMES':
      return { ...state, totalFrames: action.totalFrames };
    case 'UPDATE_ITEM': {
      const items = [...state.project.items];
      const targetFrame = Number(action.item.frameIndex);
      const idx = items.findIndex((i) => Number(i.frameIndex) === targetFrame);
      if (idx >= 0) {
        items[idx] = action.item;
      } else {
        items.push(action.item);
      }
      const draftsAfterUpdate = { ...state.drafts };
      delete draftsAfterUpdate[targetFrame];
      return { ...state, project: { ...state.project, items }, drafts: draftsAfterUpdate };
    }
    case 'REMOVE_ITEM': {
      const items = state.project.items.filter((i) => i.frameIndex !== action.frameIndex);
      const draftsAfterRemove = { ...state.drafts };
      delete draftsAfterRemove[action.frameIndex];
      return { ...state, project: { ...state.project, items }, drafts: draftsAfterRemove };
    }
    case 'SAVE_DRAFT': {
      return { ...state, drafts: { ...state.drafts, [action.frameIndex]: action.item } };
    }
    case 'CLEAR_DRAFT': {
      const draftsAfterClear = { ...state.drafts };
      delete draftsAfterClear[action.frameIndex];
      return { ...state, drafts: draftsAfterClear };
    }
    case 'COMMIT_DRAFTS': {
      const items = [...state.project.items];
      for (const [frameIdxStr, draft] of Object.entries(state.drafts)) {
        const frameIdx = Number(frameIdxStr);
        const idx = items.findIndex((i) => Number(i.frameIndex) === frameIdx);
        if (idx >= 0) {
          items[idx] = draft;
        } else {
          items.push(draft);
        }
      }
      return { ...state, project: { ...state.project, items }, drafts: {} };
    }
    case 'SET_SAVED_FILE_PATH':
      return { ...state, savedFilePath: action.path };
    case 'LOAD_PROJECT': {
      const seen = new Map<number, number>();
      const rawItems = action.project.items;
      rawItems.forEach((item, i) => seen.set(Number(item.frameIndex), i));
      const dedupedItems = [...seen.values()].sort((a, b) => a - b).map((i) => rawItems[i]);
      return {
        ...state,
        project: { ...action.project, items: dedupedItems },
        imageDataUrl: action.imageDataUrl,
        imagePath: action.imagePath,
        selectedFrameIndex: null,
        drafts: {},
      };
    }
    case 'NEW_PROJECT':
      return { ...initialProjectState };
    default:
      return state;
  }
}

// ── Multi-tab state ──

export const GAME_CONFIG_TAB_ID = 'game-config';

export interface TabState {
  id: string;
  label: string;
  projectState: ProjectState;
}

interface AppState {
  tabs: TabState[];
  activeTabId: string;
  gameConfig: GameConfig;
  gameConfigPath: string | null;
  gameConfigDirty: boolean;
}

type AppAction =
  | { type: 'ADD_TAB' }
  | { type: 'CLOSE_TAB'; tabId: string }
  | { type: 'SET_ACTIVE_TAB'; tabId: string }
  | { type: 'TAB_ACTION'; tabId: string; action: ProjectAction }
  | { type: 'SET_GAME_CONFIG'; config: GameConfig }
  | { type: 'UPDATE_GAME_CONFIG'; updates: Partial<GameConfig> }
  | { type: 'SET_GAME_CONFIG_PATH'; path: string | null }
  | { type: 'SET_GAME_CONFIG_DIRTY'; dirty: boolean }
  | { type: 'OPEN_SPRITE_MAP_TAB'; project: SpriteMapProject; imageDataUrl: string; imagePath: string; jsonPath: string }
  | { type: 'OPEN_CITY_TAB'; index: number }
  | { type: 'OPEN_NPC_TAB'; index: number };

let nextTabId = 1;
function generateTabId(): string {
  return `tab-${nextTabId++}`;
}

function createTab(): TabState {
  return {
    id: generateTabId(),
    label: 'Untitled',
    projectState: { ...initialProjectState },
  };
}

function getTabLabel(ps: ProjectState): string {
  if (ps.project.id) return ps.project.id;
  return 'Untitled';
}

const initialAppState: AppState = {
  tabs: [],
  activeTabId: GAME_CONFIG_TAB_ID,
  gameConfig: createDefaultGameConfig(),
  gameConfigPath: null,
  gameConfigDirty: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_TAB': {
      const tab = createTab();
      return { ...state, tabs: [...state.tabs, tab], activeTabId: tab.id };
    }
    case 'CLOSE_TAB': {
      const remaining = state.tabs.filter((t) => t.id !== action.tabId);
      let activeTabId = state.activeTabId;
      if (activeTabId === action.tabId) {
        if (remaining.length === 0) {
          activeTabId = GAME_CONFIG_TAB_ID;
        } else {
          const closedIdx = state.tabs.findIndex((t) => t.id === action.tabId);
          activeTabId = remaining[Math.min(closedIdx, remaining.length - 1)].id;
        }
      }
      return { ...state, tabs: remaining, activeTabId };
    }
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTabId: action.tabId };
    case 'TAB_ACTION': {
      const tabs = state.tabs.map((tab) => {
        if (tab.id !== action.tabId) return tab;
        const newProjectState = projectReducer(tab.projectState, action.action);
        return { ...tab, projectState: newProjectState, label: getTabLabel(newProjectState) };
      });
      return { ...state, tabs };
    }
    case 'SET_GAME_CONFIG':
      return { ...state, gameConfig: action.config, gameConfigDirty: false };
    case 'UPDATE_GAME_CONFIG':
      return { ...state, gameConfig: { ...state.gameConfig, ...action.updates }, gameConfigDirty: true };
    case 'SET_GAME_CONFIG_PATH':
      return { ...state, gameConfigPath: action.path };
    case 'SET_GAME_CONFIG_DIRTY':
      return { ...state, gameConfigDirty: action.dirty };
    case 'OPEN_SPRITE_MAP_TAB': {
      // Check if tab already open for this JSON path
      const existing = state.tabs.find((t) => t.projectState.savedFilePath === action.jsonPath);
      if (existing) {
        return { ...state, activeTabId: existing.id };
      }
      const newTab = createTab();
      const seen = new Map<number, number>();
      action.project.items.forEach((item, i) => seen.set(Number(item.frameIndex), i));
      const dedupedItems = [...seen.values()].sort((a, b) => a - b).map((i) => action.project.items[i]);
      newTab.projectState = {
        ...newTab.projectState,
        project: { ...action.project, items: dedupedItems },
        imageDataUrl: action.imageDataUrl,
        imagePath: action.imagePath,
        savedFilePath: action.jsonPath,
      };
      newTab.label = action.project.id || 'Untitled';
      return { ...state, tabs: [...state.tabs, newTab], activeTabId: newTab.id };
    }
    case 'OPEN_CITY_TAB': {
      const cityTabId = `city-${action.index}`;
      const existingCity = state.tabs.find((t) => t.id === cityTabId);
      if (existingCity) return { ...state, activeTabId: cityTabId };
      const cityTab: TabState = {
        id: cityTabId,
        label: `🏙️ ${state.gameConfig.cities[action.index]?.name || 'City'}`,
        projectState: { ...initialProjectState },
      };
      return { ...state, tabs: [...state.tabs, cityTab], activeTabId: cityTabId };
    }
    case 'OPEN_NPC_TAB': {
      const npcTabId = `npc-${action.index}`;
      const existingNpc = state.tabs.find((t) => t.id === npcTabId);
      if (existingNpc) return { ...state, activeTabId: npcTabId };
      const npcTab: TabState = {
        id: npcTabId,
        label: `👤 ${state.gameConfig.npcs[action.index]?.name || 'NPC'}`,
        projectState: { ...initialProjectState },
      };
      return { ...state, tabs: [...state.tabs, npcTab], activeTabId: npcTabId };
    }
    default:
      return state;
  }
}

// ── Contexts ──

interface AppContextValue {
  appState: AppState;
  appDispatch: React.Dispatch<AppAction>;
}

interface ProjectContextValue {
  state: ProjectState;
  dispatch: React.Dispatch<ProjectAction>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);
const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [appState, appDispatch] = useReducer(appReducer, initialAppState);

  // Sync active tab's project to MCP sidecar
  const activeTab = appState.tabs.find((t) => t.id === appState.activeTabId);
  useEffect(() => {
    if (activeTab && window.electronAPI?.syncSidecarState) {
      window.electronAPI.syncSidecarState(
        JSON.stringify(activeTab.projectState.project),
        activeTab.projectState.imagePath
      ).catch(() => {});
    }
  }, [activeTab?.projectState.project, activeTab?.projectState.imagePath]);

  return <AppContext.Provider value={{ appState, appDispatch }}>{children}</AppContext.Provider>;
}

export function TabProjectProvider({ tabId, children }: { tabId: string; children: ReactNode }) {
  const { appState, appDispatch } = useApp();
  const tab = appState.tabs.find((t) => t.id === tabId);
  if (!tab) return null;

  const dispatch = React.useCallback(
    (action: ProjectAction) => appDispatch({ type: 'TAB_ACTION', tabId, action }),
    [appDispatch, tabId]
  );

  return (
    <ProjectContext.Provider value={{ state: tab.projectState, dispatch }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used within TabProjectProvider');
  return ctx;
}

export { createDefaultItem, initialProjectState, createDefaultGameConfig };
