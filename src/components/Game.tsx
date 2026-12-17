import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GAME_HEIGHT, GAME_WIDTH } from '../engine/constants';
import { render } from '../engine/render';
import { GameStatus, World } from '../engine/types';
import { createWorld, dropWater, isOnCloud, step } from '../engine/world';
import { GameImages, GameImagesContext } from '../utils/Images';
import {
  Area,
  Button,
  Chip,
  colors,
  GameArea,
  GameTitle,
  Header,
  Hint,
  IconButton,
  ModalCard,
  ModalOverlay,
  OUTER_HEIGHT,
  OUTER_WIDTH,
  PAGE_PADDING,
  Stats,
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
  const hintRef = useRef<HTMLParagraphElement>(null);
  const scale = useGameScale(headerRef, hintRef);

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
        syncHud();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [syncHud]);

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

  const togglePause = () => {
    const world = worldRef.current!;
    if (world.status === 'playing') {
      world.paused = !world.paused;
      syncHud();
    }
  };

  const renderModal = () => {
    if (hud.status === 'won') {
      return (
        <Modal tone="win" icon="🎉" title={`Level ${hud.level} done!`}>
          <p>Every mosquito is gone. Ready for a harder city?</p>
          <div className="actions">
            <Button onClick={() => restart(hud.level + 1)}>Next level</Button>
          </div>
        </Modal>
      );
    }

    if (hud.status === 'lost') {
      return (
        <Modal tone="lose" icon="💥" title="Crashed!">
          <p>Your cloud hit something. Clear a path before it drops too low.</p>
          <div className="actions">
            <Button onClick={() => restart(hud.level)}>Try again</Button>
            {hud.level > 1 && (
              <Button variant="secondary" onClick={() => restart(1)}>
                Start over
              </Button>
            )}
          </div>
        </Modal>
      );
    }

    if (hud.paused) {
      return (
        <Modal tone="neutral" icon="⏸️" title="Paused">
          <p>Take a breather.</p>
          <div className="actions">
            <Button onClick={togglePause}>Resume</Button>
          </div>
        </Modal>
      );
    }

    return null;
  };

  const barWidth = OUTER_WIDTH * scale;

  return (
    <Area>
      <Header ref={headerRef} style={{ width: barWidth }}>
        <GameTitle>
          <DropIcon />
          Drop the Drop
        </GameTitle>
        <Stats>
          <Chip>
            <span className="label">Level</span>
            <span>{hud.level}</span>
          </Chip>
          <Chip aria-label={`Drops left: ${hud.dropsLeft} of ${hud.maxDrops}`}>
            {Array.from({ length: hud.maxDrops }, (_, i) => (
              <DropIcon key={i} empty={i >= hud.dropsLeft} />
            ))}
          </Chip>
          <IconButton
            aria-label={hud.paused ? 'Resume' : 'Pause'}
            disabled={hud.status !== 'playing'}
            onClick={(event) => {
              togglePause();
              event.currentTarget.blur(); // So Space drops water instead of pressing this
            }}
          >
            {hud.paused ? <PlayIcon /> : <PauseIcon />}
          </IconButton>
        </Stats>
      </Header>
      <div style={{ width: barWidth, height: OUTER_HEIGHT * scale, flexShrink: 0 }}>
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
      <Hint ref={hintRef} style={{ width: barWidth }}>
        <span className="keys">
          Press <kbd>Space</kbd> or click the cloud to drop water · <kbd>P</kbd> to pause
        </span>
        <span className="touch">Tap the cloud to drop water</span>
        {' · '}
        <a href="https://games.onepanfamily.com/">More games</a>
      </Hint>
    </Area>
  );
}

function Modal(props: {
  tone: 'win' | 'lose' | 'neutral';
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <ModalOverlay>
      <ModalCard tone={props.tone} role="dialog" aria-label={props.title}>
        <div className="icon" aria-hidden>
          {props.icon}
        </div>
        <h2>{props.title}</h2>
        {props.children}
      </ModalCard>
    </ModalOverlay>
  );
}

function DropIcon({ empty = false }: { empty?: boolean }) {
  return (
    <svg viewBox="0 0 16 20" aria-hidden>
      <path
        d="M8 1C8 1 2 8.2 2 12.5a6 6 0 0 0 12 0C14 8.2 8 1 8 1Z"
        fill={empty ? 'none' : colors.water}
        stroke={empty ? '#b7c7d6' : colors.waterDark}
        strokeWidth="1.5"
      />
      {!empty && <ellipse cx="5.8" cy="12.5" rx="1.3" ry="2.2" fill="#fff" opacity="0.6" />}
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
      <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" fill="currentColor" />
    </svg>
  );
}

/** Largest scale (up to 1) at which the play area fits between the header and hint. */
function useGameScale(
  headerRef: React.RefObject<HTMLElement>,
  hintRef: React.RefObject<HTMLElement>,
) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    function outerHeight(element: HTMLElement | null) {
      if (!element) {
        return 0;
      }
      const style = getComputedStyle(element);
      return element.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
    }
    function update() {
      const chrome = outerHeight(headerRef.current) + outerHeight(hintRef.current);
      const availableWidth = window.innerWidth - 2 * PAGE_PADDING;
      const availableHeight = window.innerHeight - 2 * PAGE_PADDING - chrome;
      setScale(
        Math.max(0.25, Math.min(1, availableWidth / OUTER_WIDTH, availableHeight / OUTER_HEIGHT)),
      );
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    // The header and hint follow the play area's width, so they can wrap
    // onto more lines once it shrinks; measure again when they do
    const observer = new ResizeObserver(update);
    [headerRef.current, hintRef.current].forEach((el) => el && observer.observe(el));
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      observer.disconnect();
    };
  }, [headerRef, hintRef]);

  return scale;
}
