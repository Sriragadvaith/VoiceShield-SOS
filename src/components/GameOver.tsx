import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { RotateCcw, Home, Trophy, Coins, ArrowRight } from 'lucide-react';

export function GameOver() {
  const { gameState, score, bestScore, coins, distance, restartGame, goToMenu } = useGameStore();

  if (gameState !== GameState.GAME_OVER) return null;

  const isNewBest = score >= bestScore && score > 0;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm pointer-events-auto">
      <div className="bg-gray-900/90 backdrop-blur-md rounded-3xl p-8 w-80 flex flex-col items-center gap-4 border border-white/10 animate-slide-up">
        <h2 className="text-4xl font-black text-red-500 mb-1">GAME OVER</h2>
        
        {isNewBest && (
          <div className="bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border border-yellow-500/30 rounded-xl px-4 py-2 text-yellow-400 font-bold text-sm flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            NEW BEST SCORE!
          </div>
        )}
        
        {/* Stats */}
        <div className="w-full space-y-3">
          <div className="flex justify-between items-center bg-white/5 rounded-xl px-4 py-3">
            <span className="text-white/60">Score</span>
            <span className="text-white font-bold text-xl tabular-nums">{score.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center bg-white/5 rounded-xl px-4 py-3">
            <span className="text-white/60">Best</span>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-400" />
              <span className="text-yellow-400 font-bold tabular-nums">{bestScore.toLocaleString()}</span>
            </div>
          </div>
          <div className="flex justify-between items-center bg-white/5 rounded-xl px-4 py-3">
            <span className="text-white/60">Distance</span>
            <span className="text-white font-semibold tabular-nums">{Math.floor(distance)}m</span>
          </div>
          <div className="flex justify-between items-center bg-white/5 rounded-xl px-4 py-3">
            <span className="text-white/60">Coins</span>
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-yellow-400" />
              <span className="text-yellow-400 font-bold tabular-nums">+{coins}</span>
            </div>
          </div>
        </div>
        
        {/* Buttons */}
        <div className="flex flex-col gap-3 w-full mt-2">
          <button
            onClick={() => restartGame()}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold py-3 px-6 rounded-xl text-lg transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <RotateCcw className="w-5 h-5" />
            Play Again
          </button>
          <button
            onClick={() => goToMenu()}
            className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <Home className="w-5 h-5" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
