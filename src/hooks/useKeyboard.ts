import { useEffect, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';

export function useKeyboard() {
  const { gameState, moveLeft, moveRight, jump, slide, pauseGame, resumeGame, startGame } = useGameStore();

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Prevent default for game keys
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
      e.preventDefault();
    }

    if (gameState === GameState.PLAYING) {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          moveLeft();
          break;
        case 'ArrowRight':
        case 'KeyD':
          moveRight();
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          jump();
          break;
        case 'ArrowDown':
        case 'KeyS':
          slide();
          break;
        case 'Escape':
          pauseGame();
          break;
      }
    } else if (gameState === GameState.PAUSED) {
      if (e.code === 'Escape') {
        resumeGame();
      }
    } else if (gameState === GameState.MENU) {
      if (e.code === 'Enter' || e.code === 'Space') {
        startGame();
      }
    }
  }, [gameState, moveLeft, moveRight, jump, slide, pauseGame, resumeGame, startGame]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}
