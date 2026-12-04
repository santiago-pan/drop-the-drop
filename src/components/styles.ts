import styled from 'styled-components';
import { GAME_HEIGHT, GAME_WIDTH } from '../engine/constants';

// The play area always has the same size in game pixels; it is scaled as a
// whole to fit smaller screens.
const GAME_BORDER = 3;
export const OUTER_WIDTH = GAME_WIDTH + 2 * GAME_BORDER;
export const OUTER_HEIGHT = GAME_HEIGHT + 2 * GAME_BORDER;
export const PAGE_PADDING = 20;

export const Area = styled.div`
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

export const GameArea = styled.div`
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

export const Header = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
`;

export const GameTitle = styled.h1`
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

export const GameModal = styled.div`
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

export const Badge = styled.div`
  background: #FF69B4;
  color: white;
  padding: 8px 16px;
  border-radius: 8px;
  font-family: 'Comic Sans MS', cursive, sans-serif;
  display: flex;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
`;
