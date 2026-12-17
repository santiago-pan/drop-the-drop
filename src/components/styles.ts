import styled, { css, keyframes } from 'styled-components';
import { GAME_HEIGHT, GAME_WIDTH } from '../engine/constants';

// The play area always has the same size in game pixels; it is scaled as a
// whole to fit smaller screens.
const GAME_BORDER = 6;
export const OUTER_WIDTH = GAME_WIDTH + 2 * GAME_BORDER;
export const OUTER_HEIGHT = GAME_HEIGHT + 2 * GAME_BORDER;
export const PAGE_PADDING = 16;

export const colors = {
  ink: '#12324f',
  inkSoft: '#4b6a86',
  water: '#1e88e5',
  waterDark: '#1565c0',
  win: '#16a34a',
  lose: '#e5484d',
  skyTop: '#4aa8e8',
  skyBottom: '#bfe6ff',
};

const short = '@media (max-height: 500px)';
const font = `'Fredoka', ui-rounded, 'SF Pro Rounded', system-ui, sans-serif`;

export const Area = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  min-height: 100dvh;
  padding: ${PAGE_PADDING}px;
  box-sizing: border-box;
  overflow: hidden;
  font-family: ${font};
  color: ${colors.ink};
  background: linear-gradient(180deg, ${colors.skyTop} 0%, ${colors.skyBottom} 100%);
`;

export const GameArea = styled.div`
  width: ${GAME_WIDTH}px;
  height: ${GAME_HEIGHT}px;
  overflow: hidden;
  position: relative;
  border: ${GAME_BORDER}px solid #fff;
  border-radius: 24px;
  box-shadow: 0 18px 40px rgba(18, 50, 79, 0.25), 0 2px 6px rgba(18, 50, 79, 0.12);
  background: linear-gradient(180deg, #e3f4ff 0%, #f4fbff 55%, #fbf8e6 100%);
  transform-origin: top left;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
`;

/** The bar above the play area: title on the left, stats on the right. */
export const Header = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  max-width: 100%;
  margin-bottom: 12px;
  box-sizing: border-box;

  ${short} {
    margin-bottom: 6px;
  }
`;

export const GameTitle = styled.h1`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: clamp(1.5rem, 4vw, 2.25rem);
  font-weight: 600;
  line-height: 1;
  color: #fff;
  letter-spacing: 0.5px;
  text-shadow: 0 2px 0 rgba(18, 50, 79, 0.18);

  ${short} {
    font-size: 1.25rem;
  }

  svg {
    height: 0.9em;
    width: auto;
    filter: drop-shadow(0 2px 0 rgba(18, 50, 79, 0.18));
  }
`;

export const Stats = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
`;

export const Chip = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 8px rgba(18, 50, 79, 0.15);
  font-size: 1rem;
  font-weight: 500;
  white-space: nowrap;

  ${short} {
    height: 28px;
    padding: 0 10px;
    font-size: 0.85rem;
    svg {
      height: 14px;
    }
  }

  .label {
    color: ${colors.inkSoft};
    font-weight: 400;
  }

  svg {
    height: 18px;
    width: auto;
  }
`;

export const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: ${colors.ink};
  box-shadow: 0 2px 8px rgba(18, 50, 79, 0.15);
  cursor: pointer;
  transition: transform 0.1s, background 0.15s;

  &:hover {
    background: #fff;
  }
  &:active {
    transform: scale(0.94);
  }
  &:disabled {
    opacity: 0.5;
    cursor: default;
  }

  ${short} {
    width: 28px;
    height: 28px;
  }

  svg {
    width: 16px;
    height: 16px;
  }
`;

export const Hint = styled.p`
  margin: 12px 0 0;

  ${short} {
    margin-top: 6px;
    font-size: 0.75rem;
  }
  font-size: 0.9rem;
  color: ${colors.inkSoft};
  text-align: center;

  a {
    color: inherit;
    font-weight: 600;
  }

  .touch {
    display: none;
  }
  @media (hover: none) {
    .keys {
      display: none;
    }
    .touch {
      display: inline;
    }
  }

  kbd {
    display: inline-block;
    padding: 1px 7px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.8);
    box-shadow: inset 0 -2px 0 rgba(18, 50, 79, 0.15);
    font-family: inherit;
    font-size: 0.8rem;
    color: ${colors.ink};
  }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const popIn = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.96); }
  to { opacity: 1; transform: none; }
`;

/** Dims the play area behind a modal card. */
export const ModalOverlay = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(18, 50, 79, 0.35);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  animation: ${fadeIn} 0.2s ease-out;
  z-index: 10;
`;

type Tone = 'win' | 'lose' | 'neutral';
const toneColor = (tone: Tone) =>
  tone === 'win' ? colors.win : tone === 'lose' ? colors.lose : colors.water;

export const ModalCard = styled.div<{ tone: Tone }>`
  width: 340px;
  padding: 28px 28px 24px;
  border-radius: 20px;
  background: #fff;
  text-align: center;
  font-family: ${font};
  color: ${colors.ink};
  box-shadow: 0 20px 50px rgba(18, 50, 79, 0.35);
  animation: ${popIn} 0.25s ease-out;

  .icon {
    font-size: 2.5rem;
    line-height: 1;
    margin-bottom: 8px;
  }

  h2 {
    margin: 0 0 6px;
    font-size: 1.75rem;
    font-weight: 600;
    color: ${(p) => toneColor(p.tone)};
  }

  p {
    margin: 0 0 20px;
    font-size: 1rem;
    line-height: 1.4;
    color: ${colors.inkSoft};
  }

  .actions {
    display: flex;
    gap: 10px;
    justify-content: center;
  }
`;

export const Button = styled.button<{ variant?: 'primary' | 'secondary' }>`
  min-width: 120px;
  padding: 11px 22px;
  border: none;
  border-radius: 999px;
  font-family: ${font};
  font-size: 1.05rem;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.1s, background 0.15s;

  &:active {
    transform: scale(0.97);
  }

  ${(p) =>
    p.variant === 'secondary'
      ? css`
          background: #eef3f8;
          color: ${colors.ink};
          &:hover {
            background: #e1e9f1;
          }
        `
      : css`
          background: ${colors.water};
          color: #fff;
          box-shadow: 0 4px 0 ${colors.waterDark};
          &:hover {
            background: #2894ef;
          }
        `}
`;
