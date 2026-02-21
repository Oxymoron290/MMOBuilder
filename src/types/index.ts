export const BONUS_FIELDS = [
  'gold', 'crit', 'attack_sword', 'attack_axe', 'attack_mace', 'attack_bow',
  'range', 'hp', 'defence_light', 'defence_heavy', 'loot_finding',
  'energy_cost', 'healing_cost', 'experience', 'bartering',
] as const;

export type BonusField = typeof BONUS_FIELDS[number];
export type Bonuses = Partial<Record<BonusField, number>>;

export interface SpriteMapRef {
  name: string;
  fileName: string;
  category: 'weapon' | 'armor';
  configFile: string;
}

export interface ClassDef {
  name: string;
  description: string;
  spriteMap?: SpriteMapRef;
  bonuses: Bonuses;
}

export interface RaceDef {
  name: string;
  description: string;
  bonuses: Bonuses;
}

export interface GameConfig {
  worldName: string;
  currencyName: string;
  startingGold: number | '';
  levelCap: number | '';
  statCap: number | '';
  classes: ClassDef[];
  races: RaceDef[];
  inventoryItems: SpriteMapRef[];
  cities: CityDef[];
  npcs: NpcDef[];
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
    inventoryItems: [],
    cities: [],
    npcs: [],
  };
}

export function createDefaultClassDef(): ClassDef {
  return { name: '', description: '', bonuses: {} };
}

export function createDefaultRaceDef(): RaceDef {
  return { name: '', description: '', bonuses: {} };
}

export interface LocationDef {
  name: string;
  type: string;
  npcId: string;
}

export interface DistrictDef {
  name: string;
  locations: LocationDef[];
}

export interface CityDef {
  name: string;
  description: string;
  bannerImage: string;
  ancestralRaces: string[];
  districts: DistrictDef[];
}

export interface NpcDef {
  name: string;
  description: string;
  race: string;
  class: string;
  homeCityName: string;
  portraitImage: string;
  spriteMap?: SpriteMapRef;
  inventory: string[];
  level: number | '';
  agility: number | '';
  strength: number | '';
  dexterity: number | '';
  intelligence: number | '';
  wisdom: number | '';
  constitution: number | '';
  charisma: number | '';
}

export function createDefaultCityDef(): CityDef {
  return { name: '', description: '', bannerImage: '', ancestralRaces: [], districts: [] };
}

export function createDefaultNpcDef(): NpcDef {
  return {
    name: '', description: '', race: '', class: '', homeCityName: '', portraitImage: '', inventory: [],
    level: '', agility: '', strength: '', dexterity: '',
    intelligence: '', wisdom: '', constitution: '', charisma: '',
  };
}

export const NPC_STAT_FIELDS = [
  'level', 'agility', 'strength', 'dexterity',
  'intelligence', 'wisdom', 'constitution', 'charisma',
] as const;

export const LOCATION_TYPES = [
  'store', 'arena', 'healer', 'blacksmith', 'tavern', 'guild', 'temple', 'other',
] as const;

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
  def_req: string;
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
    def_req: '',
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
  copyFile: (src: string, dest: string) => Promise<boolean>;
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
