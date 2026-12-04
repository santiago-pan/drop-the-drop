export type LevelSettings = {
  difficulty: number; // Max number of middle floors per building
  mosquitoChance: number; // Chance that a building has a mosquito on top
  maxDropsPerPass: number;
  cloudSpeed: number; // Pixels per second
};

export type Floor = {
  img: HTMLImageElement;
  height: number; // Height in game pixels
  type: string; // Sprite key, e.g. FLOOR_A or MOSQUITO_B
};

/** A building's floors, bottom (basement) first, roof or mosquito last. */
export type Building = Floor[];

export type Cloud = {
  x: number; // Left edge
  y: number; // Top edge
  alive: boolean;
};

export type Drop = {
  id: number;
  x: number; // Left edge
  y: number; // Top edge
  speed: number; // Pixels per second, downwards
  time: number; // Seconds since it was dropped
};

export type ExplosionKind = 'small' | 'large';

export type Explosion = {
  id: number;
  kind: ExplosionKind;
  x: number;
  y: number;
  elapsed: number; // Seconds since it started
};

export type GameStatus = 'playing' | 'won' | 'lost';

export type World = {
  level: number;
  settings: LevelSettings;
  buildings: Building[];
  cloud: Cloud;
  drops: Drop[];
  explosions: Explosion[];
  dropsLeft: number;
  status: GameStatus;
  paused: boolean;
  nextId: number;
};
