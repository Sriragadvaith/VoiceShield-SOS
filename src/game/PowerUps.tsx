import { useFrame } from '@react-three/fiber';
import { useGameStore } from '@/store/gameStore';
import { PowerUpType, GameState } from '@/lib/constants';

// This component handles power-up effects during gameplay
export function PowerUpEffects() {
  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== GameState.PLAYING) return;
    
    // Jetpack effect: keep player elevated
    if (state.hasPowerUp(PowerUpType.JETPACK)) {
      if (state.playerY < 5) {
        state.setPlayerY(Math.min(state.playerY + delta * 8, 5));
        state.setPlayerVelocityY(0);
        state.setIsGrounded(false);
      }
    }
    
    // Super sneakers: higher jumps handled in jump() - just visual indicator
    // Multiplier: handled in addScore/collectCoin
    // Magnet: handled in Collectibles
    // Hoverboard: handled in Obstacles collision
  });

  return null;
}
