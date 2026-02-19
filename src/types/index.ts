export interface GameConfig {
  worldName: string;
  currencyName: string;
  startingGold: number | '';
  levelCap: number | '';
  statCap: number | '';
  classes: string[];
  races: string[];
}

export function createDefaultGameConfig(): GameConfig {
  return {
    worldName: '',
    currencyName: '',
    startingGold: '',
    levelCap: '',
    statCap: '',
    classes: [],
    races: [],
  };
}

export interface ItemDefinition {
  id: string;
  atlas: string;
  frameIndex: number;
  type: string;
  tier: string;
  weight: string;
  name: string;
  race: string;
  iclass: string;
  cost: string;
  damage1: string;
  damage2: string;
  defence1: string;
  defence2: string;
  agil_req: string;
  str_req: string;
  dex_req: string;
  int_req: string;
  wis_req: string;
  con_req: string;
  cha_req: string;
  lvl_req: string;
  socket_count: string;
}

export interface SpriteMapProject {
  id: string;
  image: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  collectionName: string;
  category: 'weapon' | 'armor';
  items: ItemDefinition[];
}

export function createDefaultItem(atlas: string, frameIndex: number): ItemDefinition {
  return {
    id: '',
    atlas,
    frameIndex,
    type: '',
    tier: '',
    weight: '',
    name: '',
    race: '',
    iclass: '',
    cost: '',
    damage1: '',
    damage2: '',
    defence1: '',
    defence2: '',
    agil_req: '',
    str_req: '',
    dex_req: '',
    int_req: '',
    wis_req: '',
    con_req: '',
    cha_req: '',
    lvl_req: '',
    socket_count: '',
  };
}

export interface ElectronAPI {
  openFileDialog: (filters?: { name: string; extensions: string[] }[]) => Promise<string | null>;
  openJsonFileDialog: () => Promise<string | null>;
  saveFileDialog: (defaultName?: string) => Promise<string | null>;
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, data: string) => Promise<boolean>;
  readImageAsDataUrl: (filePath: string) => Promise<string>;
  fileExists: (filePath: string) => Promise<boolean>;

  // AI
  getAISettings: () => Promise<{ provider: string; apiKey: string; model: string }>;
  saveAISettings: (settings: { provider: string; apiKey: string; model: string }) => Promise<boolean>;
  analyzeFrame: (
    frameImageBase64: string,
    frameIndex: number,
    projectId: string,
    collectionName: string,
    category: string,
    existingItemsJson: string,
    currentFieldsJson: string
  ) => Promise<Partial<ItemDefinition>>;

  // Sidecar
  syncSidecarState: (projectJson: string, imagePath: string | null) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
