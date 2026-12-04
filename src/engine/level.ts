import { GameImages } from '../utils/Images';
import { BUILDING_WIDTH, FLOOR_SCALE, GAME_WIDTH } from './constants';
import { Building, Floor, LevelSettings } from './types';

export type Random = () => number;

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

/** A row of random buildings across the play area. */
export function buildCity(
  settings: LevelSettings,
  images: GameImages,
  random: Random,
): Building[] {
  const count = Math.floor(GAME_WIDTH / BUILDING_WIDTH);
  const buildings: Building[] = [];
  for (let i = 0; i < count; i++) {
    buildings.push(randomBuilding(settings, settings.mosquitoChance, images, random));
  }
  // Make sure there is at least one mosquito, otherwise the level can't be won
  if (count > 0 && !buildings.some(hasMosquito)) {
    buildings[randomIndex(count, random)] = randomBuilding(settings, 1, images, random);
  }
  return buildings;
}

export function hasMosquito(building: Building) {
  return building.some((floor) => floor.type.startsWith('MOSQUITO'));
}

export function buildingHeight(building: Building) {
  return building.reduce((height, floor) => height + floor.height, 0);
}

function randomBuilding(
  settings: LevelSettings,
  mosquitoChance: number,
  images: GameImages,
  random: Random,
): Building {
  const withMosquito = random() < mosquitoChance;
  const roof = randomFloor(withMosquito ? images.mosquitoes : images.roofs, random);
  const basement = randomFloor(images.basements, random);
  const floor = randomFloor(images.floors, random);
  const floorCount = randomIndex(settings.difficulty, random) + 1;
  return [basement, ...Array(floorCount).fill(floor), roof];
}

function randomFloor(sprites: { [key: string]: HTMLImageElement }, random: Random): Floor {
  const keys = Object.keys(sprites);
  const type = keys[randomIndex(keys.length, random)];
  const img = sprites[type];
  return { img, height: img.height * FLOOR_SCALE, type };
}

function randomIndex(count: number, random: Random) {
  return Math.floor(random() * count);
}
