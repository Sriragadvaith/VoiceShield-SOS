import { useRef, useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { GameState, GRAVITY, GROUND_Y } from '@/lib/constants';

export function useGameLoop() {
  const lastTime = useRef(0);
  const animFrame = useRef(0);

  useEffect(() => {
    const loop = (time: number) => {
      const state = useGameStore.getState();
      
      if (state.gameState !== GameState.PLAYING) {
        lastTime.current = time;
        animFrame.current = requestAnimationFrame(loop);
        return;
      }

      const delta = Math.min((time - (lastTime.current || time)) / 1000, 0.05);
      lastTime.current = time;

      // Update speed (gradually increase)
      state.updateSpeed();

      // Update distance
      state.addDistance(state.speed * delta);

      // Update jump physics
      if (!state.isGrounded) {
        const newVY = state.playerVelocityY + GRAVITY * delta;
        const newY = state.playerY + newVY * delta;

        if (newY <= GROUND_Y) {
          state.setPlayerY(GROUND_Y);
          state.setPlayerVelocityY(0);
          state.setIsJumping(false);
          state.setIsGrounded(true);
          if (!state.isSliding) {
            state.setAnimState('running' as any);
          }
        } else {
          state.setPlayerY(newY);
          state.setPlayerVelocityY(newVY);
          if (newVY < 0) {
            state.setAnimState('falling' as any);
          }
        }
      }

      // Clean up expired power-ups
      const now = Date.now();
      state.activePowerUps.forEach(p => {
        if (now > p.endTime) {
          state.removePowerUp(p.type);
        }
      });

      animFrame.current = requestAnimationFrame(loop);
    };

    animFrame.current = requestAnimationFrame(loop);

    // Pause when tab is hidden
    const handleVisibility = () => {
      if (document.hidden) {
        const state = useGameStore.getState();
        if (state.gameState === GameState.PLAYING) {
          state.pauseGame();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelAnimationFrame(animFrame.current);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);
}
