import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { SpriteMapProject, ItemDefinition, createDefaultItem } from '../types';

interface ProjectState {
  project: SpriteMapProject;
  imageDataUrl: string | null;
  imagePath: string | null;
  savedFilePath: string | null;
  selectedFrameIndex: number | null;
  totalFrames: number;
  drafts: Record<number, ItemDefinition>;
}

type ProjectAction =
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

const initialState: ProjectState = {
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
      // Deduplicate items by frameIndex (last entry wins)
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
      return { ...initialState };
    default:
      return state;
  }
}

interface ProjectContextValue {
  state: ProjectState;
  dispatch: React.Dispatch<ProjectAction>;
}

const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(projectReducer, initialState);

  // Sync state to MCP sidecar whenever project changes
  useEffect(() => {
    if (window.electronAPI?.syncSidecarState) {
      window.electronAPI.syncSidecarState(JSON.stringify(state.project), state.imagePath).catch(() => {});
    }
  }, [state.project, state.imagePath]);

  return <ProjectContext.Provider value={{ state, dispatch }}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used within ProjectProvider');
  return ctx;
}

export { createDefaultItem };
