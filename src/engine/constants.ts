import { ExplosionKind } from './types';

// Play area, in game pixels. The canvas is scaled to fit the screen.
export const GAME_WIDTH = 768;
export const GAME_HEIGHT = 431;

// Buildings
export const BUILDING_WIDTH = 42;
export const SPRITE_BUILDING_WIDTH = 84; // Width of the floor sprites
export const FLOOR_SCALE = BUILDING_WIDTH / SPRITE_BUILDING_WIDTH;

// Cloud
export const CLOUD_WIDTH = 80;
export const CLOUD_HEIGHT = 50;
export const CLOUD_STEP_DOWN = 40; // How far it sinks after each pass

// Drops
export const DROP_WIDTH = 20;
export const DROP_TIP = 20; // Distance from the top of the drop to its tip
export const DROP_SPAWN_Y = 40; // Below the top of the cloud
export const DROP_INITIAL_SPEED = 80;
// Drops speed up as dv/dt = DROP_JERK * t²
export const DROP_JERK = 250;

// Explosions: sprite strips, one frame every EXPLOSION_FRAME_TIME seconds
export const EXPLOSION_FRAME_TIME = 0.02;
export const EXPLOSION_FRAMES: Record<ExplosionKind, number> = {
  small: 43,
  large: 41,
};

// Longest step the game advances in one update. Keeps things from jumping
// (and drops from skipping over buildings) after a pause or a slow frame.
export const MAX_STEP = 0.05;
