import { useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { ArrowLeft, Target, CheckCircle2, Circle, Gift } from 'lucide-react';

export function MissionPanel() {
  const { gameState, setGameState, missions, refreshMissions, totalCoins } = useGameStore();

  useEffect(() => {
    if (gameState === GameState.MISSIONS) {
      refreshMissions();
    }
  }, [gameState, refreshMissions]);

  if (gameState !== GameState.MISSIONS) return null;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm pointer-events-auto">
      <div className="bg-gray-900/90 backdrop-blur-md rounded-3xl p-6 w-96 max-h-[80vh] overflow-y-auto border border-white/10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setGameState(GameState.MENU)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Target className="w-6 h-6 text-orange-400" />
            Daily Missions
          </h2>
          <div className="w-9" />
        </div>
        
        <div className="space-y-3">
          {missions.map((mission) => {
            const progress = Math.min(mission.progress / mission.target, 1);
            return (
              <div
                key={mission.id}
                className={`rounded-xl p-4 border transition-all ${
                  mission.completed 
                    ? 'bg-green-500/10 border-green-500/30' 
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {mission.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-white/40 shrink-0" />
                    )}
                    <span className={`text-sm font-medium ${mission.completed ? 'text-green-400' : 'text-white'}`}>
                      {mission.description}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-yellow-400 text-sm">
                    <Gift className="w-3 h-3" />
                    {mission.reward}
                  </div>
                </div>
                {/* Progress bar */}
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${progress * 100}%`,
                      background: mission.completed
                        ? 'linear-gradient(90deg, #4ade80, #22c55e)'
                        : 'linear-gradient(90deg, #FF6B35, #FFC107)',
                    }}
                  />
                </div>
                <div className="text-right text-xs text-white/40 mt-1 tabular-nums">
                  {mission.progress} / {mission.target}
                </div>
              </div>
            );
          })}
        </div>
        
        {missions.length === 0 && (
          <div className="text-center py-8 text-white/40">
            No missions available. Play a game to refresh!
          </div>
        )}
      </div>
    </div>
  );
}
