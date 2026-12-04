import { GameImages } from '../utils/Images';
import {
  BUILDING_WIDTH,
  CLOUD_HEIGHT,
  CLOUD_STEP_DOWN,
  CLOUD_WIDTH,
  DROP_INITIAL_SPEED,
  DROP_JERK,
  DROP_SPAWN_Y,
  DROP_TIP,
  DROP_WIDTH,
  EXPLOSION_FRAME_TIME,
  EXPLOSION_FRAMES,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_STEP,
} from './constants';
import { buildCity, buildingHeight, hasMosquito, levelSettings, Random } from './level';
import { Drop, ExplosionKind, World } from './types';

export function createWorld(
  level: number,
  images: GameImages,
  random: Random = Math.random,
): World {
  const settings = levelSettings(level);
  return {
    level,
    settings,
    buildings: buildCity(settings, images, random),
    cloud: { x: -CLOUD_WIDTH, y: 0, alive: true },
    drops: [],
    explosions: [],
    dropsLeft: settings.maxDropsPerPass,
    status: 'playing',
    paused: false,
    nextId: 1,
  };
}

/** Advances the world by dt seconds. */
export function step(world: World, dt: number) {
  if (world.paused) {
    return;
  }
  dt = Math.min(dt, MAX_STEP);
  moveCloud(world, dt);
  moveDrops(world, dt);
  ageExplosions(world, dt);
}

/** Lets go of a drop from the middle of the cloud, if one is allowed. */
export function dropWater(world: World): boolean {
  const { cloud } = world;
  if (world.paused || world.status !== 'playing' || !cloud.alive || world.dropsLeft <= 0) {
    return false;
  }
  world.dropsLeft -= 1;
  world.drops.push({
    id: world.nextId++,
    x: cloud.x + CLOUD_WIDTH / 2 - DROP_WIDTH / 2,
    y: cloud.y + DROP_SPAWN_Y,
    speed: DROP_INITIAL_SPEED,
    time: 0,
  });
  return true;
}

/** Whether a point (in game pixels) is on the cloud. */
export function isOnCloud(world: World, x: number, y: number) {
  const { cloud } = world;
  return (
    cloud.alive &&
    x >= cloud.x &&
    x <= cloud.x + CLOUD_WIDTH &&
    y >= cloud.y &&
    y <= cloud.y + CLOUD_HEIGHT
  );
}

function moveCloud(world: World, dt: number) {
  const { cloud } = world;
  // The cloud stops once the level is won, and is gone once it has crashed
  if (!cloud.alive || world.status !== 'playing') {
    return;
  }

  cloud.x += world.settings.cloudSpeed * dt;
  if (cloud.x > GAME_WIDTH) {
    // Start a new pass, a bit lower, with the drops refilled
    cloud.x = -CLOUD_WIDTH;
    cloud.y += CLOUD_STEP_DOWN;
    world.dropsLeft = world.settings.maxDropsPerPass;
  }

  if (cloudHitsSomething(world)) {
    cloud.alive = false;
    world.status = 'lost';
    addExplosion(world, 'large', cloud.x + CLOUD_WIDTH / 2 - 12, cloud.y + CLOUD_HEIGHT / 2);
  }
}

function cloudHitsSomething(world: World) {
  const { cloud } = world;
  const bottom = cloud.y + CLOUD_HEIGHT;
  if (bottom > GAME_HEIGHT) {
    return true;
  }
  // The building just ahead of the cloud's middle-front
  const index = Math.floor((cloud.x + CLOUD_WIDTH - BUILDING_WIDTH / 2) / BUILDING_WIDTH);
  const building = world.buildings[index];
  return building !== undefined && bottom > GAME_HEIGHT - buildingHeight(building);
}

function moveDrops(world: World, dt: number) {
  const remaining: Drop[] = [];
  for (const drop of world.drops) {
    drop.time += dt;
    drop.speed += DROP_JERK * drop.time ** 2 * dt;
    drop.y += drop.speed * dt;

    const hit = dropTarget(world, drop);
    if (hit === undefined) {
      remaining.push(drop);
      continue;
    }
    addExplosion(world, 'small', drop.x, drop.y);
    if (hit !== null) {
      world.buildings[hit] = world.buildings[hit].slice(0, -1);
      checkWin(world);
    }
  }
  world.drops = remaining;
}

/**
 * The index of the building a drop has hit, null for the ground,
 * or undefined if it hasn't hit anything yet.
 */
function dropTarget(world: World, drop: Drop): number | null | undefined {
  const tip = drop.y + DROP_TIP;
  if (tip > GAME_HEIGHT) {
    return null;
  }
  const index = Math.floor((drop.x + DROP_WIDTH / 2) / BUILDING_WIDTH);
  const building = world.buildings[index];
  if (building && tip > GAME_HEIGHT - buildingHeight(building)) {
    return index;
  }
  return undefined;
}

function checkWin(world: World) {
  // A drop still falling after the cloud crashed must not turn a loss into a win
  if (world.status === 'playing' && !world.buildings.some(hasMosquito)) {
    world.status = 'won';
  }
}

function addExplosion(world: World, kind: ExplosionKind, x: number, y: number) {
  world.explosions.push({ id: world.nextId++, kind, x, y, elapsed: 0 });
}

function ageExplosions(world: World, dt: number) {
  for (const explosion of world.explosions) {
    explosion.elapsed += dt;
  }
  world.explosions = world.explosions.filter(
    (explosion) => explosionFrame(explosion.elapsed) < EXPLOSION_FRAMES[explosion.kind],
  );
}

export function explosionFrame(elapsed: number) {
  // Small epsilon so 0.02 * n doesn't land a hair short of frame n
  return Math.floor(elapsed / EXPLOSION_FRAME_TIME + 1e-9);
}
