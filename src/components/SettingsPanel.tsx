import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { ArrowLeft, Volume2, VolumeX, Trash2 } from 'lucide-react';

export function SettingsPanel() {
  const { gameState, setGameState, musicVolume, sfxVolume, setMusicVolume, setSfxVolume } = useGameStore();

  if (gameState !== GameState.SETTINGS) return null;

  const resetProgress = () => {
    if (confirm('Are you sure? This will delete all your progress!')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm pointer-events-auto">
      <div className="bg-gray-900/90 backdrop-blur-md rounded-3xl p-6 w-80 border border-white/10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setGameState(GameState.MENU)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-2xl font-bold text-white">Settings</h2>
          <div className="w-9" />
        </div>
        
        <div className="space-y-5">
          {/* Music volume */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-white/70" />
                <span className="text-white text-sm">Music</span>
              </div>
              <span className="text-white/50 text-sm tabular-nums">{Math.round(musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={musicVolume}
              onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
              className="w-full accent-orange-500 h-2"
            />
          </div>
          
          {/* SFX volume */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <VolumeX className="w-4 h-4 text-white/70" />
                <span className="text-white text-sm">Sound Effects</span>
              </div>
              <span className="text-white/50 text-sm tabular-nums">{Math.round(sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={sfxVolume}
              onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
              className="w-full accent-orange-500 h-2"
            />
          </div>
          
          {/* Controls info */}
          <div className="bg-white/5 rounded-xl p-4">
            <h3 className="text-white font-semibold text-sm mb-2">Controls</h3>
            <div className="space-y-1 text-white/50 text-xs">
              <div className="flex justify-between">
                <span>Move Left</span>
                <span className="text-white/70">A / ←</span>
              </div>
              <div className="flex justify-between">
                <span>Move Right</span>
                <span className="text-white/70">D / →</span>
              </div>
              <div className="flex justify-between">
                <span>Jump</span>
                <span className="text-white/70">W / ↑ / Space</span>
              </div>
              <div className="flex justify-between">
                <span>Slide</span>
                <span className="text-white/70">S / ↓</span>
              </div>
              <div className="flex justify-between">
                <span>Pause</span>
                <span className="text-white/70">Esc</span>
              </div>
            </div>
          </div>
          
          {/* Reset */}
          <button
            onClick={resetProgress}
            className="flex items-center justify-center gap-2 w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-semibold py-2.5 px-4 rounded-xl text-sm transition-all"
          >
            <Trash2 className="w-4 h-4" />
            Reset All Progress
          </button>
        </div>
      </div>
    </div>
  );
}
