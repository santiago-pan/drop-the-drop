import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GAME_HEIGHT, GAME_WIDTH } from '../engine/constants';
import { render } from '../engine/render';
import { GameStatus, World } from '../engine/types';
import { createWorld, dropWater, isOnCloud, step } from '../engine/world';
import { GameImages, GameImagesContext } from '../utils/Images';
import {
  Area,
  Badge,
  GameArea,
  GameModal,
  GameTitle,
  Header,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  PAGE_PADDING,
} from './styles';

/** What the React UI around the canvas needs to know about the world. */
type Hud = {
  level: number;
  dropsLeft: number;
  maxDrops: number;
  status: GameStatus;
  paused: boolean;
};

function hudOf(world: World): Hud {
  return {
    level: world.level,
    dropsLeft: world.dropsLeft,
    maxDrops: world.settings.maxDropsPerPass,
    status: world.status,
    paused: world.paused,
  };
}

function sameHud(a: Hud, b: Hud) {
  return (
    a.level === b.level &&
    a.dropsLeft === b.dropsLeft &&
    a.maxDrops === b.maxDrops &&
    a.status === b.status &&
    a.paused === b.paused
  );
}

export function Game() {
  const images = useContext<GameImages>(GameImagesContext);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  if (worldRef.current === null) {
    worldRef.current = createWorld(1, images);
  }
  const [hud, setHud] = useState<Hud>(() => hudOf(worldRef.current!));

  const headerRef = useRef<HTMLDivElement>(null);
  const scale = useGameScale(headerRef);

  const syncHud = useCallback(() => {
    const next = hudOf(worldRef.current!);
    setHud((prev) => (sameHud(prev, next) ? prev : next));
  }, []);

  const restart = (level: number) => {
    worldRef.current = createWorld(level, images);
    syncHud();
  };

  // Game loop: advance the world, draw it, update the HUD if it changed
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    canvas.width = GAME_WIDTH * dpr;
    canvas.height = GAME_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      step(worldRef.current!, (now - last) / 1000);
      last = now;
      render(ctx, worldRef.current!, images);
      syncHud();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [images, syncHud]);

  // Keyboard: space drops water, P pauses
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const world = worldRef.current!;
      if (event.code === 'Space') {
        if (event.target instanceof HTMLButtonElement) {
          return;
        }
        event.preventDefault(); // Don't scroll the page
        if (!event.repeat) {
          dropWater(world);
        }
      } else if (event.code === 'KeyP' && !event.repeat && world.status === 'playing') {
        world.paused = !world.paused;
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Mouse and touch: tap the cloud to drop water
  const toGamePoint = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * GAME_WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * GAME_HEIGHT) / rect.height,
    };
  };

  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = toGamePoint(event);
    if (isOnCloud(worldRef.current!, x, y)) {
      event.preventDefault();
      dropWater(worldRef.current!);
    }
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = toGamePoint(event);
    event.currentTarget.style.cursor = isOnCloud(worldRef.current!, x, y) ? 'pointer' : '';
  };

  const renderModal = () => {
    if (hud.status === 'won') {
      return (
        <GameModal className="win">
          <h2>🎉 Level {hud.level} Done! 🎉</h2>
          <p>You've successfully destroyed all the mosquitoes!</p>
          <button onClick={() => restart(hud.level + 1)} className="next">
            Next Level
          </button>
        </GameModal>
      );
    }

    if (hud.status === 'lost') {
      return (
        <GameModal className="lose">
          <h2>💥 Game Over! 💥</h2>
          <p>Your cloud crashed! Try to avoid hitting buildings and the ground.</p>
          <button onClick={() => restart(hud.level)}>Try Again</button>
          {hud.level > 1 && (
            <button onClick={() => restart(1)} className="restart">
              Start Over
            </button>
          )}
        </GameModal>
      );
    }

    if (hud.paused) {
      return (
        <GameModal>
          <h2>Paused</h2>
          <p>Press P to continue.</p>
        </GameModal>
      );
    }

    return null;
  };

  return (
    <Area>
      <Header ref={headerRef}>
        <GameTitle>Drop the Drop</GameTitle>
        <div
          style={{
            marginBottom: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: OUTER_WIDTH * scale,
            maxWidth: '100%',
          }}
        >
          <Badge>
            <span style={{ marginRight: '8px' }}>⭐</span>
            <span>Level {hud.level}</span>
          </Badge>
          <Badge>
            <span style={{ marginRight: '8px' }}>💧</span>
            <span>
              Drops Left: {hud.dropsLeft}/{hud.maxDrops}
            </span>
          </Badge>
        </div>
      </Header>
      <div style={{ width: OUTER_WIDTH * scale, height: OUTER_HEIGHT * scale, flexShrink: 0 }}>
        <GameArea style={{ transform: `scale(${scale})` }}>
          <canvas
            ref={canvasRef}
            style={{ position: 'absolute', top: 0, left: 0, width: GAME_WIDTH, height: GAME_HEIGHT }}
            onClick={handleClick}
            onMouseMove={handleMouseMove}
          />
          {renderModal()}
        </GameArea>
      </div>
    </Area>
  );
}

/** Largest scale (up to 1) at which the play area fits below the header. */
function useGameScale(headerRef: React.RefObject<HTMLDivElement>) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    function update() {
      const headerHeight = headerRef.current?.offsetHeight ?? 0;
      const availableWidth = window.innerWidth - 2 * PAGE_PADDING;
      const availableHeight = window.innerHeight - 2 * PAGE_PADDING - headerHeight;
      setScale(
        Math.max(0.25, Math.min(1, availableWidth / OUTER_WIDTH, availableHeight / OUTER_HEIGHT)),
      );
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [headerRef]);

  return scale;
}
