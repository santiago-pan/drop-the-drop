import { GameImages } from '../utils/Images';
import {
  BUILDING_WIDTH,
  CLOUD_WIDTH,
  DROP_WIDTH,
  EXPLOSION_FRAMES,
  GAME_HEIGHT,
  GAME_WIDTH,
} from './constants';
import { explosionFrame } from './world';
import { Explosion, World } from './types';

/** Draws the world. The context must be set up in game pixels. */
export function render(ctx: CanvasRenderingContext2D, world: World, images: GameImages) {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Back to front: cloud, buildings, drops, explosions
  if (world.cloud.alive) {
    drawScaled(ctx, images.clouds.CLOUD_1, world.cloud.x, world.cloud.y, CLOUD_WIDTH);
  }

  world.buildings.forEach((building, index) => {
    const x = index * BUILDING_WIDTH;
    let bottom = GAME_HEIGHT;
    for (const floor of building) {
      bottom -= floor.height;
      ctx.drawImage(floor.img, x, bottom, BUILDING_WIDTH, floor.height);
    }
  });

  const dropImage = images.waterDrops.WATER1;
  for (const drop of world.drops) {
    drawScaled(ctx, dropImage, drop.x, drop.y, DROP_WIDTH);
  }

  for (const explosion of world.explosions) {
    drawExplosion(ctx, explosion, images);
  }
}

/** Draws an image at the given width, keeping its proportions. */
function drawScaled(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
) {
  ctx.drawImage(img, x, y, width, (img.height * width) / img.width);
}

function drawExplosion(ctx: CanvasRenderingContext2D, explosion: Explosion, images: GameImages) {
  // Each explosion sprite is a strip of square-ish frames side by side
  const strip =
    explosion.kind === 'large' ? images.explosions.EXPLOSION_2 : images.explosions.EXPLOSION_1;
  const frames = EXPLOSION_FRAMES[explosion.kind];
  const frame = explosionFrame(explosion.elapsed);
  if (frame >= frames) {
    return;
  }
  const frameWidth = strip.width / frames;
  ctx.drawImage(
    strip,
    frame * frameWidth,
    0,
    frameWidth,
    strip.height,
    explosion.x - frameWidth / 2 + 12,
    explosion.y - frameWidth / 2,
    frameWidth,
    strip.height,
  );
}
