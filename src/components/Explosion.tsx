import { useContext, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { useStore } from '../store/store';
import { GameImages, GameImagesContext } from '../utils/Images';

type ExplosionAreaProps = {
  x: number;
  y: number;
  width: number;
};

const ExplosionImageStyle = styled.div<ExplosionAreaProps>`
  position: absolute;
  width: ${(props) => props.width}px;
  height: auto;
  object-fit: contain;
  overflow: hidden;
`;

const ExplosionImageStyleAttr = styled(ExplosionImageStyle).attrs(
  (props: ExplosionAreaProps) => ({
    style: {
      top: `${props.y}px`,
      left: `${props.x}px`,
    },
  }),
)``;

type ExplostionFrameProps = {
  frame: number;
  totalWidth: number;
  width: number;
};

const ExplosionFrameStyle = styled.img<ExplostionFrameProps>``;

const ExplosionFrameStyleAttr = styled(ExplosionFrameStyle).attrs(
  (props: ExplostionFrameProps) => ({
    style: {
      width: `${props.totalWidth}px`,
      transform: `translate(${-1 * props.frame * props.width}px)`,
    },
  }),
)``;

export type IExplosion = {
  id: string;
  type: 'explosion1' | 'explosion2' | 'explosion3';
  initX: number;
  initY: number;
};

type ExplosionProps = IExplosion & { tick: number };

export function Explosion(props: ExplosionProps) {
  const images = useContext<GameImages>(GameImagesContext);

  let explosion = null;
  let frames: number = 0;
  if (props.type === 'explosion1') {
    explosion = images.explosions.EXPLOSION_1;
    frames = 43;
  } else if (props.type === 'explosion2') {
    explosion = images.explosions.EXPLOSION_2;
    frames = 41;
  } else {
    frames = 43;
    explosion = images.explosions.EXPLOSION_1;
  }

  const frame = useFrame(props.tick);
  const done = frame >= frames;

  useEffect(() => {
    if (done) {
      useStore.getState().removeExplosion(props.id);
    }
  }, [done, props.id]);

  if (done) {
    return null;
  }

  const totalWidth = explosion.width;
  const width = totalWidth / frames;

  return (
    <ExplosionImageStyleAttr
      x={props.initX - width / 2 + 12}
      y={props.initY - width / 2}
      width={width}
    >
      <ExplosionFrameStyleAttr
        src={explosion.src}
        frame={frame}
        totalWidth={totalWidth}
        width={width}
        draggable={false}
      />
    </ExplosionImageStyleAttr>
  );
}

/** Advances the animation one frame per game tick. */
function useFrame(tick: number) {
  const frame = useRef(0);
  const lastTick = useRef(tick);
  if (tick !== lastTick.current) {
    lastTick.current = tick;
    frame.current += 1;
  }
  return frame.current;
}
