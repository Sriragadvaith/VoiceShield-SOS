import { useGameStore } from '@/store/gameStore';
import { GameState, PowerUpType } from '@/lib/constants';
import { Pause, Coins, Zap, Magnet, Rocket, Star, Shield } from 'lucide-react';

const powerUpIcons: Record<PowerUpType, { icon: typeof Zap; color: string; label: string }> = {
  [PowerUpType.MAGNET]: { icon: Magnet, color: '#FF4488', label: 'Magnet' },
  [PowerUpType.JETPACK]: { icon: Rocket, color: '#44AAFF', label: 'Jetpack' },
  [PowerUpType.SUPER_SNEAKERS]: { icon: Zap, color: '#44FF44', label: 'Sneakers' },
  [PowerUpType.MULTIPLIER]: { icon: Star, color: '#FFD700', label: '2x' },
  [PowerUpType.HOVERBOARD]: { icon: Shield, color: '#AA44FF', label: 'Board' },
};

export function GameHUD() {
  const { gameState, score, distance, coins, activePowerUps, pauseGame, scoreMultiplier } = useGameStore();

  if (gameState !== GameState.PLAYING) return null;

  return (
    <div className="absolute inset-x-0 top-0 z-10 pointer-events-none">
      {/* Top bar */}
      <div className="flex items-start justify-between p-4 pointer-events-auto">
        {/* Score and distance */}
        <div className="flex flex-col gap-1">
          <div className="bg-black/50 backdrop-blur-sm rounded-xl px-4 py-2">
            <div className="text-white font-bold text-2xl tabular-nums">
              {score.toLocaleString()}
              {scoreMultiplier > 1 && (
                <span className="text-yellow-400 text-sm ml-2">×{scoreMultiplier}</span>
              )}
            </div>
            <div className="text-white/60 text-xs">SCORE</div>
          </div>
          <div className="bg-black/50 backdrop-blur-sm rounded-xl px-4 py-1.5">
            <div className="text-white font-semibold tabular-nums">
              {Math.floor(distance)}m
            </div>
          </div>
        </div>

        {/* Pause button */}
        <button
          onClick={() => pauseGame()}
          className="bg-black/50 backdrop-blur-sm p-3 rounded-xl hover:bg-black/70 transition-colors"
        >
          <Pause className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Coins counter */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none">
        <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full">
          <Coins className="w-5 h-5 text-yellow-400" />
          <span className="text-white font-bold tabular-nums">{coins}</span>
        </div>
      </div>

      {/* Active power-ups */}
      {activePowerUps.length > 0 && (
        <div className="absolute left-4 top-28 flex flex-col gap-2 pointer-events-none">
          {activePowerUps.map((pu) => {
            const info = powerUpIcons[pu.type];
            const Icon = info.icon;
            const remaining = Math.max(0, Math.ceil((pu.endTime - Date.now()) / 1000));
            return (
              <div
                key={pu.type}
                className="flex items-center gap-2 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg"
                style={{ borderLeft: `3px solid ${info.color}` }}
              >
                <Icon className="w-4 h-4" style={{ color: info.color }} />
                <span className="text-white text-sm font-semibold">{info.label}</span>
                <span className="text-white/60 text-xs tabular-nums">{remaining}s</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
