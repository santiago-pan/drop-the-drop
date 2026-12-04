import { useContext, useEffect, useMemo, useRef } from 'react';
import styled from 'styled-components';
import uuidv1 from 'uuid/v1';
import { useStore } from '../store/store';
import { GameImagesContext } from '../utils/Images';
import { IFloor, getBuildingHeight } from './Bamboo';

// Style

type DropAreaProps = {
  x: number;
  y: number;
  rotation: number;
  width: number;
};

const DropStyle = styled.img<DropAreaProps>`
  position: absolute;
  width: ${(props) => props.width}px;
  height: auto;
  object-fit: contain;
  transform: rotate(${(props) => props.rotation}deg);
`;

const DropStyleAttr = styled(DropStyle).attrs((props: any) => ({
  style: {
    top: `${props.y}px`,
    left: `${props.x}px`,
  },
}))``;

// Drop configuration
export const DROP_WIDTH = 20;
const DROP_IMPACT_OFFSET = 20; // Distance from the top of the drop to its tip
const DROP_INITIAL_SPEED = 80;
// The drop speeds up as dv/dt = DROP_JERK * t², the same curve the
// previous per-frame update gave at 50 fps, but independent of frame rate.
const DROP_JERK = 250;

export type IWaterDrop = {
  id: string;
  type: 'water1' | 'water2' | 'water3';
  initX: number;
  initY: number;
};

type WaterDropProps = IWaterDrop & { tick: number; timeDiff: number };

export default function WaterDrop(props: WaterDropProps) {
  const buildings = useStore((s) => s.buildings);
  const forestHeight = useStore((s) => s.forestHeight);
  const buildingWidth = useStore((s) => s.buildingWidth);

  const x = props.initX;
  const y = useDropPosition(props.initY, props.tick, props.timeDiff);

  const hitIndex = checkTargetImpact(
    buildings,
    forestHeight,
    buildingWidth,
    x + DROP_WIDTH / 2,
    y + DROP_IMPACT_OFFSET,
  );
  const impact = hitIndex !== undefined;

  const handled = useRef(false);
  useEffect(() => {
    if (!impact || handled.current) {
      return;
    }
    handled.current = true;
    const store = useStore.getState();
    store.removeWaterDrop(props.id);
    addExplosion(x, y);
    if (hitIndex !== null) {
      store.removeFloor(hitIndex);
      // Check win condition after potentially destroying a mosquito
      store.checkWinCondition();
    }
  }, [impact, hitIndex, x, y, props.id]);

  const images = useContext(GameImagesContext);
  const waterDropImage = useMemo(() => {
    return images.waterDrops[props.type.replace('water', 'WATER')];
  }, [props.type, images]);

  return (
    <DropStyleAttr
      src={waterDropImage.src}
      x={x}
      y={y}
      width={DROP_WIDTH}
      rotation={0}
      draggable={false}
    />
  );
}

/** Advances the drop once per game tick. */
function useDropPosition(initY: number, tick: number, timeDiff: number) {
  const state = useRef({ y: initY, speed: DROP_INITIAL_SPEED, time: 0, tick });

  if (tick !== state.current.tick) {
    const s = state.current;
    const dt = timeDiff / 1000;
    s.tick = tick;
    s.time += dt;
    s.speed += DROP_JERK * s.time ** 2 * dt;
    s.y += s.speed * dt;
  }

  return state.current.y;
}

/**
 * Returns the index of the building hit, null for the ground,
 * or undefined if the drop hasn't hit anything yet.
 */
function checkTargetImpact(
  buildings: Array<IFloor[]>,
  forestHeight: number,
  buildingWidth: number,
  x: number,
  y: number,
): number | null | undefined {
  if (y > forestHeight) {
    return null;
  }

  const buildingIndex = Math.floor(x / buildingWidth);
  const building = buildings[buildingIndex];

  if (building && y > forestHeight - getBuildingHeight(building)) {
    return buildingIndex;
  }
  return undefined;
}

function addExplosion(initX: number, initY: number) {
  useStore.getState().addExplosion({
    id: uuidv1(),
    type: 'explosion1',
    initX,
    initY,
  });
}
