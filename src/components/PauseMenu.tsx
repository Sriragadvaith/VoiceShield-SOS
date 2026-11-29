import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { Play, Home, Volume2, VolumeX } from 'lucide-react';

export function PauseMenu() {
  const { gameState, resumeGame, goToMenu, musicVolume, sfxVolume, setMusicVolume, setSfxVolume } = useGameStore();

  if (gameState !== GameState.PAUSED) return null;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-auto">
      <div className="bg-gray-900/90 backdrop-blur-md rounded-3xl p-8 w-80 flex flex-col items-center gap-4 border border-white/10">
        <h2 className="text-3xl font-bold text-white mb-2">PAUSED</h2>
        
        {/* Volume controls */}
        <div className="w-full space-y-3">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-white/70 shrink-0" />
            <span className="text-white/70 text-sm w-14">Music</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={musicVolume}
              onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
              className="flex-1 accent-orange-500 h-2"
            />
          </div>
          <div className="flex items-center gap-3">
            <VolumeX className="w-5 h-5 text-white/70 shrink-0" />
            <span className="text-white/70 text-sm w-14">SFX</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={sfxVolume}
              onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
              className="flex-1 accent-orange-500 h-2"
            />
          </div>
        </div>
        
        <div className="flex flex-col gap-3 w-full mt-2">
          <button
            onClick={() => resumeGame()}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold py-3 px-6 rounded-xl text-lg transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <Play className="w-5 h-5" fill="white" />
            Resume
          </button>
          <button
            onClick={() => goToMenu()}
            className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <Home className="w-5 h-5" />
            Main Menu
          </button>
        </div>
        
        <p className="text-white/30 text-xs mt-2">Press ESC to resume</p>
      </div>
    </div>
  );
}
