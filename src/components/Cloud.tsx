import { useCallback, useEffect, useRef } from 'react';
import styled from 'styled-components';
import uuidv1 from 'uuid/v1';
import { useStore } from '../store/store';
import cloud from './../assets/images/ic_cloud_1.png';
import { IFloor, getBuildingHeight } from './Bamboo';
import { IExplosion } from './Explosion';
import { DROP_WIDTH } from './WaterDrop';

// Cloud configuration (speed comes from the level settings)
const CLOUD_WIDTH = 80;
const CLOUD_HEIGHT = 50;
const DOWN_SPEED = 40;

type CloudAreaProps = {
  x: number;
  y: number;
};

const CloudStyle = styled.img<CloudAreaProps>`
  position: absolute;
  width: ${CLOUD_WIDTH}px;
  height: auto;
  object-fit: contain;
`;

const CloudStyleAttr = styled(CloudStyle).attrs(
  (props: { x: number; y: number }) => ({
    style: {
      top: `${props.y}px`,
      left: `${props.x}px`,
      cursor: 'pointer',
    },
  }),
)``;

type CloudProps = {
  tick: number;
  timeDiff: number;
  paused: boolean;
};

export function Cloud(props: CloudProps) {
  const buildings = useStore((s) => s.buildings);
  const forestWidth = useStore((s) => s.forestWidth);
  const forestHeight = useStore((s) => s.forestHeight);
  const buildingWidth = useStore((s) => s.buildingWidth);
  const gamePaused = useStore((s) => s.gamePaused);
  const cloudResetTrigger = useStore((s) => s.cloudResetTrigger);
  const cloudSpeed = useStore((s) => s.cloudSpeed);

  const { x, y, pass } = useCloudPosition(
    props.tick,
    props.timeDiff,
    cloudSpeed,
    forestWidth,
    !gamePaused,
    cloudResetTrigger,
  );

  const impact = checkImpact(buildings, forestHeight, buildingWidth, x, y);

  // Latest values for event handlers, which outlive a single render
  const latest = useRef({ x, y, canDrop: false });
  latest.current = { x, y, canDrop: !props.paused && !gamePaused && !impact };

  const createWaterDrop = useCallback(() => {
    const { x, y, canDrop } = latest.current;
    const store = useStore.getState();
    if (canDrop && store.useDrops()) {
      store.addWaterDrop({
        id: uuidv1(),
        type: 'water1',
        initX: x + CLOUD_WIDTH / 2 - DROP_WIDTH / 2,
        initY: y + 40,
      });
    }
  }, []);

  // Handle click/touch on the cloud
  const handleCloudClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    createWaterDrop();
  };

  // Handle keyboard events (space bar)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.target instanceof HTMLButtonElement) {
        return;
      }
      event.preventDefault(); // Don't scroll the page
      if (!event.repeat) {
        createWaterDrop();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [createWaterDrop]);

  // Each new pass across the screen refills the drops
  useEffect(() => {
    if (pass > 0) {
      useStore.getState().resetDropsCounter();
    }
  }, [pass]);

  const crashed = useRef(false);
  useEffect(() => {
    if (impact && !crashed.current) {
      crashed.current = true;
      const store = useStore.getState();
      store.destroyCloud();
      store.addExplosion(
        newExplosion(x + CLOUD_WIDTH / 2 - 12, y + CLOUD_HEIGHT / 2),
      );
    }
  }, [impact, x, y]);

  return (
    <CloudStyleAttr
      src={cloud}
      x={x}
      y={y}
      draggable={false}
      onClick={handleCloudClick}
    />
  );
}

/**
 * Moves the cloud once per game tick. Renders caused by anything else
 * (store updates, new drops, explosions) don't move it.
 */
function useCloudPosition(
  tick: number,
  timeDiff: number,
  speed: number,
  forestWidth: number,
  active: boolean,
  resetTrigger: number,
) {
  const x = useRef(-CLOUD_WIDTH);
  const y = useRef(0);
  const pass = useRef(0);
  const lastTick = useRef(tick);
  const lastResetTrigger = useRef(resetTrigger);

  // Reset cloud position when cloudResetTrigger changes (game is restarted)
  if (resetTrigger !== lastResetTrigger.current) {
    lastResetTrigger.current = resetTrigger;
    x.current = -CLOUD_WIDTH;
    y.current = 0;
  }

  if (tick !== lastTick.current) {
    lastTick.current = tick;
    // Don't update position if game is paused (win state)
    if (active) {
      x.current += (timeDiff / 1000) * speed;
      if (x.current > forestWidth) {
        x.current = -CLOUD_WIDTH;
        y.current += DOWN_SPEED;
        pass.current += 1;
      }
    }
  }

  return { x: x.current, y: y.current, pass: pass.current };
}

function checkImpact(
  buildings: Array<IFloor[]>,
  forestHeight: number,
  buildingWidth: number,
  x: number,
  y: number,
): boolean {
  // Hitting the ground
  if (y + CLOUD_HEIGHT > forestHeight) {
    return true;
  }

  const xOffset = buildingWidth / 2;
  const buildingIndex = Math.floor((x + CLOUD_WIDTH - xOffset) / buildingWidth);
  const building = buildings[buildingIndex];

  if (building) {
    const buildingHeight = getBuildingHeight(building);

    if (y + CLOUD_HEIGHT > forestHeight - buildingHeight) {
      return true;
    }
  }
  return false;
}

function newExplosion(initX: number, initY: number): IExplosion {
  return { id: uuidv1(), type: 'explosion2', initX, initY };
}
