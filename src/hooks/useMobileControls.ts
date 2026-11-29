import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';

interface TouchStart {
  x: number;
  y: number;
  time: number;
}

const SWIPE_THRESHOLD = 30;
const SWIPE_TIME_LIMIT = 300;

export function useMobileControls() {
  const touchStart = useRef<TouchStart | null>(null);
  const { gameState, moveLeft, moveRight, jump, slide } = useGameStore();

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (gameState !== GameState.PLAYING) return;
    e.preventDefault();
    const touch = e.touches[0];
    touchStart.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  }, [gameState]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (gameState !== GameState.PLAYING || !touchStart.current) return;
    e.preventDefault();
    
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    const dt = Date.now() - touchStart.current.time;
    
    if (dt > SWIPE_TIME_LIMIT) {
      touchStart.current = null;
      return;
    }
    
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    
    if (absDx > SWIPE_THRESHOLD || absDy > SWIPE_THRESHOLD) {
      if (absDx > absDy) {
        // Horizontal swipe
        if (dx > 0) {
          moveRight();
        } else {
          moveLeft();
        }
      } else {
        // Vertical swipe
        if (dy < 0) {
          jump();
        } else {
          slide();
        }
      }
    }
    
    touchStart.current = null;
  }, [gameState, moveLeft, moveRight, jump, slide]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (gameState === GameState.PLAYING) {
      e.preventDefault();
    }
  }, [gameState]);

  useEffect(() => {
    const canvas = document.querySelector('canvas');
    const target = canvas || document;
    
    target.addEventListener('touchstart', handleTouchStart as EventListener, { passive: false });
    target.addEventListener('touchend', handleTouchEnd as EventListener, { passive: false });
    target.addEventListener('touchmove', handleTouchMove as EventListener, { passive: false });
    
    return () => {
      target.removeEventListener('touchstart', handleTouchStart as EventListener);
      target.removeEventListener('touchend', handleTouchEnd as EventListener);
      target.removeEventListener('touchmove', handleTouchMove as EventListener);
    };
  }, [handleTouchStart, handleTouchEnd, handleTouchMove]);
}
