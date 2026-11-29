import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';

export function MobileControls() {
  const { gameState, moveLeft, moveRight, jump, slide } = useGameStore();

  if (gameState !== GameState.PLAYING) return null;

  // Only show on touch devices
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouchDevice) return null;

  return (
    <div className="absolute bottom-4 inset-x-4 z-10 pointer-events-auto flex justify-between items-end md:hidden">
      {/* Left side - directional controls */}
      <div className="flex flex-col items-center gap-2">
        <button
          onTouchStart={(e) => { e.preventDefault(); jump(); }}
          className="w-16 h-16 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center active:bg-white/30 transition-colors"
        >
          <ChevronUp className="w-8 h-8 text-white" />
        </button>
        <div className="flex gap-2">
          <button
            onTouchStart={(e) => { e.preventDefault(); moveLeft(); }}
            className="w-16 h-16 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center active:bg-white/30 transition-colors"
          >
            <ChevronLeft className="w-8 h-8 text-white" />
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); slide(); }}
            className="w-16 h-16 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center active:bg-white/30 transition-colors"
          >
            <ChevronDown className="w-8 h-8 text-white" />
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); moveRight(); }}
            className="w-16 h-16 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center active:bg-white/30 transition-colors"
          >
            <ChevronRight className="w-8 h-8 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
