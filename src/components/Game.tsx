import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { useStore } from '../store/store';
import { GameImages, GameImagesContext } from '../utils/Images';
import { Cloud } from './Cloud';
import WaterDrop from './WaterDrop';
import { Explosion } from './Explosion';
import { Forest } from './Forest';

// The play area always has the same logical size, so what you see matches
// the hit detection; it is scaled as a whole to fit smaller screens.
const GAME_WIDTH = 768;
const GAME_HEIGHT = 431;
const GAME_BORDER = 3;
const OUTER_WIDTH = GAME_WIDTH + 2 * GAME_BORDER;
const OUTER_HEIGHT = GAME_HEIGHT + 2 * GAME_BORDER;
const PAGE_PADDING = 20;

const Area = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #87CEEB;
  padding: ${PAGE_PADDING}px;
  box-sizing: border-box;
  overflow: hidden;
`;

const GameArea = styled.div`
  width: ${GAME_WIDTH}px;
  height: ${GAME_HEIGHT}px;
  background: #8FBC8F;
  margin: 0px;
  overflow: hidden;
  position: relative;
  border: ${GAME_BORDER}px solid #FF69B4;
  border-radius: 20px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  background-image: linear-gradient(to bottom, #8FBC8F, #98FB98);
  transform-origin: top left;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
`;

const Header = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
`;

const GameTitle = styled.h1`
  font-family: 'Comic Sans MS', cursive, sans-serif;
  font-size: 3.5rem;
  color: #FF69B4;
  text-align: center;
  margin: 20px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
  letter-spacing: 2px;
  animation: bounce 2s infinite;

  @keyframes bounce {
    0%, 20%, 50%, 80%, 100% {
      transform: translateY(0);
    }
    40% {
      transform: translateY(-20px);
    }
    60% {
      transform: translateY(-10px);
    }
  }
  
  @media (max-width: 768px) {
    font-size: 2.5rem;
    margin: 10px 0;
  }
  
  @media (max-width: 480px) {
    font-size: 2rem;
  }

  @media (max-height: 500px) {
    font-size: 1.8rem;
    margin: 5px 0;
  }
`;

const GameModal = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(255, 255, 255, 0.95);
  padding: 25px;
  border-radius: 15px;
  text-align: center;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
  z-index: 1000;
  width: 80%;
  max-width: 350px;
  border: 3px solid;
  animation: fadeIn 0.5s;

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  &.win {
    border-color: #4CAF50;
    h2 {
      color: #4CAF50;
    }
  }

  &.lose {
    border-color: #FF5252;
    h2 {
      color: #FF5252;
    }
  }

  h2 {
    font-family: 'Comic Sans MS', cursive, sans-serif;
    font-size: 2rem;
    margin-bottom: 15px;
    text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.2);
  }

  p {
    margin-bottom: 20px;
    font-family: 'Comic Sans MS', cursive, sans-serif;
    font-size: 1.1rem;
  }

  button {
    background: #4CAF50;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 10px;
    font-size: 1.1rem;
    cursor: pointer;
    transition: background 0.3s;
    font-family: 'Comic Sans MS', cursive, sans-serif;

    &:hover {
      background: #45a049;
    }

    &.next {
      background: #2196F3;
      &:hover {
        background: #0b7dda;
      }
    }

    &.restart {
      margin-left: 10px;
      background: #9E9E9E;
      &:hover {
        background: #757575;
      }
    }
  }
`;

const Badge = styled.div`
  background: #FF69B4;
  color: white;
  padding: 8px 16px;
  border-radius: 8px;
  font-family: 'Comic Sans MS', cursive, sans-serif;
  display: flex;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
`;

const TICK_RATE = 20;
// Longest step the game advances in one tick. Keeps things from jumping
// (and drops from skipping over buildings) after a pause or when the
// browser throttles a background tab.
const MAX_TIME_DIFF = 50;

type GameState = {
  tick: number;
  timestamp: number;
  timeDiff: number;
};

function initialGameState(): GameState {
  return { tick: 0, timestamp: Date.now(), timeDiff: TICK_RATE };
}

export function Game(props: {}) {
  const images = useContext<GameImages>(GameImagesContext);
  const buildScene = useStore((s) => s.buildScene);
  const resetGame = useStore((s) => s.resetGame);
  const cloud = useStore((s) => s.cloud);
  const hasWon = useStore((s) => s.hasWon);
  const waterDrops = useStore((s) => s.waterDrops);
  const explosions = useStore((s) => s.explosions);
  const dropsLeft = useStore((s) => s.dropsLeft);
  const maxDropsPerPass = useStore((s) => s.maxDropsPerPass);
  const level = useStore((s) => s.level);

  const [gameState, setGameState] = useState<GameState>(initialGameState);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const headerRef = useRef<HTMLDivElement>(null);
  const scale = useGameScale(headerRef);

  const handleRestart = (nextLevel: number = level) => {
    resetGame(nextLevel);
    buildScene(images);
    setPaused(false);
    setGameState(initialGameState());
  };

  useEffect(() => {
    buildScene(images);
  }, [images, buildScene]);

  useEffect(() => {
    const interval = setInterval(onTick, TICK_RATE);

    function onTick() {
      setGameState((gameState) => {
        const now = Date.now();
        if (pausedRef.current) {
          // Keep the clock current so resuming doesn't count the paused time
          return { ...gameState, timestamp: now };
        }
        return {
          tick: gameState.tick + 1,
          timestamp: now,
          timeDiff: Math.min(now - gameState.timestamp, MAX_TIME_DIFF),
        };
      });
    }

    return () => clearInterval(interval);
  }, []);

  const forestMemo = useMemo(() => {
    return <Forest />;
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code === 'KeyP' && !event.repeat) {
        setPaused((paused) => !paused);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Render the game with modals overlaid when needed
  const renderGameModals = () => {
    if (hasWon) {
      return (
        <GameModal className="win">
          <h2>🎉 Level {level} Done! 🎉</h2>
          <p>You've successfully destroyed all the mosquitoes!</p>
          <button onClick={() => handleRestart(level + 1)} className="next">
            Next Level
          </button>
        </GameModal>
      );
    }

    if (!cloud) {
      return (
        <GameModal className="lose">
          <h2>💥 Game Over! 💥</h2>
          <p>Your cloud crashed! Try to avoid hitting buildings and the ground.</p>
          <button onClick={() => handleRestart()}>Try Again</button>
          {level > 1 && (
            <button onClick={() => handleRestart(1)} className="restart">
              Start Over
            </button>
          )}
        </GameModal>
      );
    }

    if (paused) {
      return (
        <GameModal>
          <h2>Paused</h2>
          <p>Press P to continue.</p>
        </GameModal>
      );
    }

    return null;
  }

  return (
    <Area>
      <Header ref={headerRef}>
        <GameTitle>Drop the Drop</GameTitle>
        <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: OUTER_WIDTH * scale, maxWidth: '100%' }}>
          <Badge>
            <span style={{ marginRight: '8px' }}>⭐</span>
            <span>Level {level}</span>
          </Badge>
          <Badge>
            <span style={{ marginRight: '8px' }}>💧</span>
            <span>Drops Left: {dropsLeft}/{maxDropsPerPass}</span>
          </Badge>
        </div>
      </Header>
      <div style={{ width: OUTER_WIDTH * scale, height: OUTER_HEIGHT * scale, flexShrink: 0 }}>
        <GameArea style={{ transform: `scale(${scale})` }}>
          {cloud && (
            <Cloud
              tick={gameState.tick}
              timeDiff={gameState.timeDiff}
              paused={paused}
              {...props}
            />
          )}
          {forestMemo}
          {Array.from(waterDrops.values()).map((waterDrop) => (
            <WaterDrop
              key={waterDrop.id}
              tick={gameState.tick}
              timeDiff={gameState.timeDiff}
              {...waterDrop}
            />
          ))}
          {Array.from(explosions.values()).map((explosion) => (
            <Explosion {...explosion} key={explosion.id} tick={gameState.tick} />
          ))}
          {renderGameModals()}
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
        Math.max(
          0.25,
          Math.min(1, availableWidth / OUTER_WIDTH, availableHeight / OUTER_HEIGHT),
        ),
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
