import { create } from 'zustand';
import { DEFAULT_BUILDING_WIDTH, IFloor } from '../components/Bamboo';
import { IWaterDrop } from '../components/WaterDrop';
import { IExplosion } from '../components/Explosion';
import { GameImages } from '../utils/Images';

export type LevelSettings = {
  difficulty: number; // Max number of middle floors per building
  mosquitoChance: number; // Chance that a building has a mosquito on top
  maxDropsPerPass: number;
  cloudSpeed: number; // Pixels per second
};

/** How hard each level is. Every setting levels off at a cap. */
export function levelSettings(level: number): LevelSettings {
  const step = level - 1;
  return {
    difficulty: Math.min(3 + Math.floor(step / 2), 5),
    mosquitoChance: Math.min(0.3 + 0.05 * step, 0.6),
    maxDropsPerPass: Math.max(5 - Math.floor(step / 3), 3),
    cloudSpeed: Math.min(100 + 10 * step, 160),
  };
}

export type GameStore = {
  frameRate: number;
  forestWidth: number;
  forestHeight: number;
  buildingWidth: number;
  level: number;
  difficulty: number;
  mosquitoChance: number;
  cloudSpeed: number;
  buildings: Array<IFloor[]>;
  waterDrops: Map<string, IWaterDrop>;
  explosions: Map<string, IExplosion>;
  cloud: boolean;
  hasWon: boolean;
  gamePaused: boolean;
  dropsLeft: number;
  maxDropsPerPass: number;
  cloudResetTrigger: number; // Incremented to trigger cloud position reset
  addBuilding: (building: IFloor[]) => void;
  removeBuilding: (index: number) => void;
  addWaterDrop: (waterDrop: IWaterDrop) => void;
  removeWaterDrop: (id: string) => void;
  addExplosion: (explosion: IExplosion) => void;
  removeExplosion: (id: string) => void;
  removeFloor: (index: number) => void;
  destroyCloud: () => void;
  resetDropsCounter: () => void;
  useDrops: () => boolean;
  buildScene: (images: GameImages) => void;
  checkWinCondition: () => void;
  /** Restarts the game at the given level (the current one by default). */
  resetGame: (level?: number) => void;
};

const firstLevel = levelSettings(1);

export const useStore = create<GameStore>((set, get) => ({
  frameRate: 25,
  forestWidth: 768,
  forestHeight: 431,
  level: 1,
  ...firstLevel,
  buildingWidth: 42,
  buildings: new Array<[]>(),
  waterDrops: new Map<string, IWaterDrop>(),
  explosions: new Map<string, IExplosion>(),
  cloud: true,
  hasWon: false,
  gamePaused: false,
  dropsLeft: firstLevel.maxDropsPerPass,
  cloudResetTrigger: 0,
  buildScene: (images: GameImages) => {
    const { forestWidth, buildingWidth, difficulty, mosquitoChance } = get();

    const numBuildings = Math.floor(forestWidth / buildingWidth);
    const factor = buildingWidth / DEFAULT_BUILDING_WIDTH;
    const buildings: IFloor[][] = [];
    for (let index = 0; index < numBuildings; index++) {
      const building = getRandomBuilding(
        difficulty,
        mosquitoChance,
        factor,
        images,
      );
      buildings.push(building);
    }
    // Make sure there is at least one mosquito, otherwise the level can't be won
    if (numBuildings > 0 && !buildings.some(hasMosquito)) {
      const index = randomFloorIndex(numBuildings);
      buildings[index] = getRandomBuilding(difficulty, 1, factor, images);
    }
    set(() => ({ buildings }));
  },
  // Actions
  addBuilding: (building: IFloor[]) => {
    set((state) => ({ buildings: [...state.buildings, building] }));
  },
  removeBuilding: (index: number) => {
    set((state) => ({
      buildings: state.buildings.filter((_, i) => i !== index),
    }));
  },
  addWaterDrop: (waterDrop: IWaterDrop) => {
    set((state) => ({
      waterDrops: new Map(state.waterDrops).set(waterDrop.id, waterDrop),
    }));
  },
  removeWaterDrop: (id: string) => {
    set((state) => {
      const waterDrops = new Map(state.waterDrops);
      waterDrops.delete(id);
      return { waterDrops };
    });
  },
  addExplosion: (explosion: IExplosion) => {
    set((state) => ({
      explosions: new Map(state.explosions).set(explosion.id, explosion),
    }));
  },
  removeExplosion: (id: string) => {
    set((state) => {
      const explosions = new Map(state.explosions);
      explosions.delete(id);
      return { explosions };
    });
  },
  removeFloor: (index: number) => {
    set((state) => {
      const building = state.buildings[index];
      const newBuilding = [...building];
      newBuilding.splice(newBuilding.length - 1, 1);
      const buildings = [...state.buildings];
      buildings.splice(index, 1, newBuilding);
      return { buildings };
    });
  },
  destroyCloud: () => {
    set(() => ({ cloud: false }));
  },
  resetDropsCounter: () => {
    set((state) => ({ dropsLeft: state.maxDropsPerPass }));
  },
  useDrops: () => {
    const { dropsLeft } = get();
    if (dropsLeft <= 0) {
      return false; // No drops left
    }
    set((state) => ({ dropsLeft: state.dropsLeft - 1 }));
    return true; // Successfully used a drop
  },
  checkWinCondition: () => {
    const { buildings, cloud, hasWon } = get();

    // A drop still falling after the cloud crashed must not turn a loss into a win
    if (!cloud || hasWon) {
      return;
    }

    // Check if all mosquitoes have been destroyed - this is the only win condition
    const allMosquitoesDestroyed = !buildings.some(hasMosquito);

    if (allMosquitoesDestroyed) {
      // If player won, set hasWon and pause the game
      set(() => ({ hasWon: true, gamePaused: true }));
    }
  },
  resetGame: (level?: number) => {
    set((state) => {
      const nextLevel = level ?? state.level;
      const settings = levelSettings(nextLevel);
      return {
        level: nextLevel,
        ...settings,
        buildings: [],
        waterDrops: new Map<string, IWaterDrop>(),
        explosions: new Map<string, IExplosion>(),
        cloud: true,
        hasWon: false,
        gamePaused: false,
        dropsLeft: settings.maxDropsPerPass,
        cloudResetTrigger: state.cloudResetTrigger + 1, // Increment to trigger cloud position reset
      };
    });
  },
}));

function hasMosquito(building: IFloor[]) {
  return building.some((floor) => floor.type.startsWith('MOSQUITO'));
}

function getRandomBuilding(
  difficulty: number,
  mosquitoChance: number,
  factor: number,
  images: GameImages,
): IFloor[] {
  // Randomly decide if this building should have a mosquito
  const withMosquito = Math.random() < mosquitoChance;
  const roof = getRandomFloor(
    withMosquito ? images.mosquitoes : images.roofs,
    factor,
  );
  const basement = getRandomFloor(images.basements, factor);
  const floor = getRandomFloor(images.floors, factor);
  const numFloors = randomFloorIndex(difficulty) + 1;
  const floors = Array(numFloors).fill(floor);
  return [basement, ...floors, roof];
}

function getRandomFloor(
  floors: { [key: string]: HTMLImageElement },
  factor: number,
): IFloor {
  const floorIndex = randomFloorIndex(Object.keys(floors).length);
  const img = Object.values(floors)[floorIndex];
  const type = Object.keys(floors)[floorIndex];
  return {
    img,
    height: img.height * factor,
    type,
  };
}

function randomFloorIndex(numFloors: number) {
  return Math.floor(Math.random() * numFloors);
}
