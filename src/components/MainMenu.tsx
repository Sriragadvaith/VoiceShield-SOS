import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { Play, User, Target, Settings, Trophy, Coins } from 'lucide-react';

export function MainMenu() {
  const { gameState, setGameState, startGame, bestScore, totalCoins, loadSavedData } = useGameStore();

  if (gameState !== GameState.MENU) return null;

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-auto">
      {/* Background overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />
      
      {/* Title */}
      <div className="relative z-10 text-center mb-8 animate-slide-up">
        <h1 className="text-6xl md:text-8xl font-black tracking-wider" style={{
          background: 'linear-gradient(135deg, #FF6B35, #FFC107, #FF6B35)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textShadow: 'none',
          filter: 'drop-shadow(0 4px 20px rgba(255, 107, 53, 0.5))',
        }}>
          FRIEND
        </h1>
        <h1 className="text-5xl md:text-7xl font-black tracking-[0.3em]" style={{
          background: 'linear-gradient(135deg, #FFC107, #FF6B35, #FFC107)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 4px 20px rgba(255, 193, 7, 0.5))',
        }}>
          SURFERS
        </h1>
      </div>

      {/* Stats bar */}
      <div className="relative z-10 flex gap-6 mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <span className="text-white font-bold">{bestScore.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full">
          <Coins className="w-5 h-5 text-yellow-400" />
          <span className="text-white font-bold">{totalCoins.toLocaleString()}</span>
        </div>
      </div>

      {/* Menu buttons */}
      <div className="relative z-10 flex flex-col gap-3 w-64 animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <button
          onClick={() => startGame()}
          className="flex items-center justify-center gap-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold py-4 px-8 rounded-2xl text-xl transition-all duration-200 hover:scale-105 active:scale-95 animate-pulse-glow"
        >
          <Play className="w-7 h-7" fill="white" />
          PLAY
        </button>
        
        <button
          onClick={() => setGameState(GameState.CHARACTER)}
          className="flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
        >
          <User className="w-5 h-5" />
          Character
        </button>
        
        <button
          onClick={() => setGameState(GameState.MISSIONS)}
          className="flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
        >
          <Target className="w-5 h-5" />
          Missions
        </button>
        
        <button
          onClick={() => setGameState(GameState.SETTINGS)}
          className="flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
        >
          <Settings className="w-5 h-5" />
          Settings
        </button>
      </div>

      {/* Footer */}
      <div className="relative z-10 mt-8 text-white/40 text-sm animate-slide-up" style={{ animationDelay: '0.4s' }}>
        Press ENTER or SPACE to play
      </div>
    </div>
  );
}
