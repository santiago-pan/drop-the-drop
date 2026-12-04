import { GameImages } from '../utils/Images';
import {
  BUILDING_WIDTH,
  CLOUD_HEIGHT,
  CLOUD_WIDTH,
  EXPLOSION_FRAME_TIME,
  EXPLOSION_FRAMES,
  GAME_HEIGHT,
  GAME_WIDTH,
} from './constants';
import { buildingHeight, hasMosquito, levelSettings } from './level';
import { Building, Floor, World } from './types';
import { createWorld, dropWater, isOnCloud, step } from './world';

// Fake sprites: only their size matters to the engine
const sprite = (height: number) => ({ width: 84, height } as HTMLImageElement);
const images = {
  roofs: { ROOF_A: sprite(32) },
  mosquitoes: { MOSQUITO_A: sprite(64) },
  floors: { FLOOR_A: sprite(64) },
  basements: { FLOOR_BASEMENT_A: sprite(32) },
} as unknown as GameImages;

const floor = (type: string, height = 16): Floor => ({ img: sprite(height * 2), height, type });
const building = (...types: string[]): Building => types.map((type) => floor(type));
const flat = (): Building => [];

/** A world whose city is the given buildings, padded with empty lots. */
function worldWith(buildings: Building[], level = 1): World {
  const world = createWorld(level, images);
  const count = Math.floor(GAME_WIDTH / BUILDING_WIDTH);
  world.buildings = Array.from({ length: count }, (_, i) => buildings[i] ?? flat());
  return world;
}

/** Runs the world for a number of seconds in small steps. */
function run(world: World, seconds: number, dt = 1 / 60) {
  for (let t = 0; t < seconds; t += dt) {
    step(world, dt);
  }
}

/** Runs the world until every drop has landed. */
function runUntilLanded(world: World) {
  for (let i = 0; i < 1000 && world.drops.length > 0; i++) {
    step(world, 1 / 60);
  }
}

/** Puts the cloud so a drop from it lands on building `index`. */
function cloudAbove(world: World, index: number) {
  world.cloud.x = index * BUILDING_WIDTH + BUILDING_WIDTH / 2 - CLOUD_WIDTH / 2;
}

describe('levelSettings', () => {
  it('gets harder each level and stops at the caps', () => {
    expect(levelSettings(1)).toEqual({
      difficulty: 3,
      mosquitoChance: 0.3,
      maxDropsPerPass: 5,
      cloudSpeed: 100,
    });
    expect(levelSettings(4)).toMatchObject({ maxDropsPerPass: 4, cloudSpeed: 130 });
    const late = levelSettings(50);
    expect(late.difficulty).toBe(5);
    expect(late.mosquitoChance).toBeCloseTo(0.6);
    expect(late.maxDropsPerPass).toBe(3);
    expect(late.cloudSpeed).toBe(160);
  });
});

describe('createWorld', () => {
  it('fills the play area with buildings', () => {
    const world = createWorld(1, images);
    expect(world.buildings).toHaveLength(Math.floor(GAME_WIDTH / BUILDING_WIDTH));
    expect(world.dropsLeft).toBe(5);
    expect(world.status).toBe('playing');
  });

  it('always places at least one mosquito', () => {
    // 0.99 is above any mosquito chance, so no building would get one by luck
    const world = createWorld(1, images, () => 0.99);
    expect(world.buildings.filter(hasMosquito)).toHaveLength(1);
  });
});

describe('cloud', () => {
  it('moves right at the level speed', () => {
    const world = worldWith([]);
    world.cloud.x = 0;
    step(world, 0.05);
    expect(world.cloud.x).toBeCloseTo(5); // 100 px/s
  });

  it('caps a long step so it does not jump', () => {
    const world = worldWith([]);
    world.cloud.x = 0;
    step(world, 3);
    expect(world.cloud.x).toBeCloseTo(5);
  });

  it('starts a new, lower pass with the drops refilled', () => {
    const world = worldWith([]);
    world.cloud.x = GAME_WIDTH - 1;
    world.dropsLeft = 0;
    step(world, 0.05);
    expect(world.cloud).toMatchObject({ x: -CLOUD_WIDTH, y: 40 });
    expect(world.dropsLeft).toBe(5);
  });

  it('crashes into a building and loses the game', () => {
    const tall = building('FLOOR_BASEMENT_A', 'FLOOR_A', 'FLOOR_A', 'ROOF_A');
    const world = worldWith([tall, tall, tall, tall, tall, tall]);
    world.cloud.y = GAME_HEIGHT - buildingHeight(tall) - CLOUD_HEIGHT + 1;
    world.cloud.x = 0;
    step(world, 0.01);
    expect(world.status).toBe('lost');
    expect(world.cloud.alive).toBe(false);
    expect(world.explosions.map((e) => e.kind)).toEqual(['large']);
  });

  it('crashes into the ground', () => {
    const world = worldWith([]);
    world.cloud.y = GAME_HEIGHT - CLOUD_HEIGHT + 1;
    step(world, 0.01);
    expect(world.status).toBe('lost');
  });

  it('stops moving once the level is won', () => {
    const world = worldWith([]);
    world.status = 'won';
    const x = world.cloud.x;
    run(world, 1);
    expect(world.cloud.x).toBe(x);
  });

  it('can be tapped', () => {
    const world = worldWith([]);
    world.cloud.x = 100;
    expect(isOnCloud(world, 140, 25)).toBe(true);
    expect(isOnCloud(world, 90, 25)).toBe(false);
  });
});

describe('drops', () => {
  it('uses one drop each, and none when there are none left', () => {
    const world = worldWith([]);
    for (let i = 0; i < 5; i++) {
      expect(dropWater(world)).toBe(true);
    }
    expect(dropWater(world)).toBe(false);
    expect(world.drops).toHaveLength(5);
    expect(world.dropsLeft).toBe(0);
  });

  it('cannot be dropped while paused, after winning, or after crashing', () => {
    const paused = worldWith([]);
    paused.paused = true;
    const won = worldWith([]);
    won.status = 'won';
    const lost = worldWith([]);
    lost.status = 'lost';
    lost.cloud.alive = false;
    for (const world of [paused, won, lost]) {
      expect(dropWater(world)).toBe(false);
    }
  });

  it('knocks the top floor off the building it hits', () => {
    const world = worldWith([
      building('FLOOR_BASEMENT_A', 'FLOOR_A', 'ROOF_A'),
      building('FLOOR_BASEMENT_A', 'MOSQUITO_A'),
    ]);
    world.settings = { ...world.settings, cloudSpeed: 0 };
    cloudAbove(world, 0);
    dropWater(world);
    runUntilLanded(world);
    expect(world.drops).toHaveLength(0);
    expect(world.buildings[0].map((f) => f.type)).toEqual(['FLOOR_BASEMENT_A', 'FLOOR_A']);
    expect(world.explosions.map((e) => e.kind)).toEqual(['small']);
    expect(world.status).toBe('playing');
  });

  it('wins the level when the last mosquito is hit', () => {
    const world = worldWith([building('FLOOR_BASEMENT_A', 'MOSQUITO_A')]);
    world.settings = { ...world.settings, cloudSpeed: 0 };
    cloudAbove(world, 0);
    dropWater(world);
    run(world, 3);
    expect(world.status).toBe('won');
  });

  it('does not turn a crash into a win', () => {
    const world = worldWith([building('FLOOR_BASEMENT_A', 'MOSQUITO_A')]);
    world.settings = { ...world.settings, cloudSpeed: 0 };
    cloudAbove(world, 0);
    dropWater(world);
    world.status = 'lost';
    world.cloud.alive = false;
    run(world, 3);
    expect(world.buildings[0].some((f) => f.type === 'MOSQUITO_A')).toBe(false);
    expect(world.status).toBe('lost');
  });

  it('falls to the ground on an empty lot without changing the city', () => {
    const world = worldWith([]);
    world.settings = { ...world.settings, cloudSpeed: 0 };
    cloudAbove(world, 3);
    dropWater(world);
    runUntilLanded(world);
    expect(world.drops).toHaveLength(0);
    expect(world.explosions).toHaveLength(1);
  });

  it('freezes while paused', () => {
    const world = worldWith([]);
    dropWater(world);
    world.paused = true;
    const y = world.drops[0].y;
    run(world, 1);
    expect(world.drops[0].y).toBe(y);
  });
});

describe('explosions', () => {
  it('go away once their animation has played', () => {
    const world = worldWith([]);
    world.settings = { ...world.settings, cloudSpeed: 0 };
    world.explosions.push({ id: 99, kind: 'small', x: 0, y: 0, elapsed: 0 });
    const duration = EXPLOSION_FRAMES.small * EXPLOSION_FRAME_TIME;
    run(world, duration - 0.05, 0.01);
    expect(world.explosions).toHaveLength(1);
    run(world, 0.1, 0.01);
    expect(world.explosions).toHaveLength(0);
  });
});
