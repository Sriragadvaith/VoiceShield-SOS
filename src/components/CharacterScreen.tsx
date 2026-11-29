import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { GameState } from '@/lib/constants';
import { ArrowLeft, ShoppingCart, Check, Lock } from 'lucide-react';
import { Player } from '@/game/Player';

function RotatingCharacter() {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.5;
    }
  });

  return (
    <group ref={groupRef} position={[0, -1, 0]}>
      <Player />
    </group>
  );
}

function CharacterPreview() {
  return (
    <Canvas camera={{ position: [0, 1, 4], fov: 45 }} style={{ height: '300px' }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} />
      <pointLight position={[-3, 3, 2]} intensity={0.4} color="#FFD700" />
      <RotatingCharacter />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2}
      />
    </Canvas>
  );
}

export function CharacterScreen() {
  const { gameState, setGameState, outfits, currentOutfit, totalCoins, purchaseOutfit, equipOutfit } = useGameStore();

  if (gameState !== GameState.CHARACTER) return null;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm pointer-events-auto">
      <div className="bg-gray-900/90 backdrop-blur-md rounded-3xl p-6 w-96 max-h-[85vh] overflow-y-auto border border-white/10">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setGameState(GameState.MENU)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-2xl font-bold text-white">Character</h2>
          <div className="flex items-center gap-1 text-yellow-400 text-sm font-bold">
            🪙 {totalCoins}
          </div>
        </div>

        {/* 3D Preview */}
        <div className="rounded-2xl overflow-hidden bg-gradient-to-b from-gray-800 to-gray-900 mb-4">
          <CharacterPreview />
          <div className="text-center text-white/60 text-xs py-2">Drag to rotate</div>
        </div>

        {/* Outfits */}
        <h3 className="text-white font-semibold text-sm mb-3">OUTFITS</h3>
        <div className="grid grid-cols-2 gap-2">
          {outfits.map((outfit) => {
            const isEquipped = currentOutfit === outfit.id;
            const canBuy = totalCoins >= outfit.cost;
            
            return (
              <button
                key={outfit.id}
                onClick={() => {
                  if (outfit.unlocked) {
                    equipOutfit(outfit.id);
                  } else if (canBuy) {
                    purchaseOutfit(outfit.id);
                  }
                }}
                className={`p-3 rounded-xl border transition-all text-left ${
                  isEquipped
                    ? 'border-orange-500 bg-orange-500/10'
                    : outfit.unlocked
                    ? 'border-white/10 bg-white/5 hover:bg-white/10'
                    : 'border-white/5 bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-6 h-6 rounded-full border-2 border-white/20"
                    style={{ background: outfit.shirtColor }}
                  />
                  <span className="text-white text-sm font-medium truncate">{outfit.name}</span>
                </div>
                <div className="text-white/40 text-xs mb-2">{outfit.description}</div>
                {isEquipped ? (
                  <div className="flex items-center gap-1 text-orange-400 text-xs font-semibold">
                    <Check className="w-3 h-3" /> Equipped
                  </div>
                ) : outfit.unlocked ? (
                  <div className="text-green-400 text-xs font-semibold">Tap to equip</div>
                ) : (
                  <div className="flex items-center gap-1 text-xs">
                    {canBuy ? (
                      <span className="flex items-center gap-1 text-yellow-400 font-semibold">
                        <ShoppingCart className="w-3 h-3" /> {outfit.cost} coins
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-white/30">
                        <Lock className="w-3 h-3" /> {outfit.cost} coins
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
