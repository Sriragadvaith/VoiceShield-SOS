import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { Player } from './Player';
import { CameraController } from './CameraController';
import { TrackGenerator } from './TrackGenerator';
import { Obstacles } from './Obstacles';
import { Collectibles } from './Collectibles';
import { PowerUpEffects } from './PowerUps';
import { NPCs } from './NPCs';
import { useGameStore } from '@/store/gameStore';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useGameLoop } from '@/hooks/useGameLoop';
import { useMobileControls } from '@/hooks/useMobileControls';
import { GameState } from '@/lib/constants';
import { audioManager } from '@/lib/assets';

function GameScene() {
  const gameState = useGameStore((s) => s.gameState);
  const isPlaying = gameState === GameState.PLAYING;

  return (
    <>
      <CameraController />

      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[20, 30, 10]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={100}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <pointLight position={[-10, 15, -10]} intensity={0.3} color="#FFD700" />
      <hemisphereLight args={['#87CEEB', '#3a3a3a', 0.4]} />

      {/* Sky */}
      <Sky
        distance={450000}
        sunPosition={[100, 50, 100]}
        inclination={0.49}
        azimuth={0.25}
        rayleigh={0.5}
      />

      {/* Fog for depth */}
      <fog attach="fog" args={['#87CEEB', 60, 200]} />

      {/* Environment */}
      <TrackGenerator />

      {/* Player */}
      <Player />

      {/* Game objects - only when playing */}
      {isPlaying && (
        <>
          <Obstacles />
          <Collectibles />
          <PowerUpEffects />
        </>
      )}

      {/* Background NPCs */}
      <NPCs />
    </>
  );
}

function LoadingScreen() {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-game-dark">
      <div className="text-center">
        <div className="text-4xl font-black mb-4" style={{
          background: 'linear-gradient(135deg, #FF6B35, #FFC107)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          FRIEND SURFERS
        </div>
        <div className="w-48 h-1.5 bg-white/10 rounded-full mx-auto overflow-hidden">
          <div className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full animate-pulse" style={{ width: '60%' }} />
        </div>
        <p className="text-white/40 text-sm mt-3">Loading...</p>
      </div>
    </div>
  );
}

export function GameCanvas() {
  useKeyboard();
  useGameLoop();
  useMobileControls();

  useEffect(() => {
    // Initialize audio on first user interaction
    const initAudio = () => {
      audioManager.init();
      document.removeEventListener('click', initAudio);
      document.removeEventListener('keydown', initAudio);
      document.removeEventListener('touchstart', initAudio);
    };
    document.addEventListener('click', initAudio);
    document.addEventListener('keydown', initAudio);
    document.addEventListener('touchstart', initAudio);

    // Load saved data
    useGameStore.getState().loadSavedData();

    return () => {
      document.removeEventListener('click', initAudio);
      document.removeEventListener('keydown', initAudio);
      document.removeEventListener('touchstart', initAudio);
    };
  }, []);

  // Start/stop music based on game state
  useEffect(() => {
    const unsub = useGameStore.subscribe(
      (s) => s.gameState,
      (gameState) => {
        if (gameState === GameState.PLAYING) {
          audioManager.startMusic();
        } else if (gameState === GameState.GAME_OVER) {
          audioManager.stopMusic();
          audioManager.play('gameover');
        } else if (gameState === GameState.MENU) {
          audioManager.stopMusic();
        }
      }
    );
    return unsub;
  }, []);

  // Sync audio volumes
  useEffect(() => {
    const unsub1 = useGameStore.subscribe(
      (s) => s.musicVolume,
      (vol) => audioManager.setMusicVolume(vol)
    );
    const unsub2 = useGameStore.subscribe(
      (s) => s.sfxVolume,
      (vol) => audioManager.setSfxVolume(vol)
    );
    return () => { unsub1(); unsub2(); };
  }, []);

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Canvas
        shadows
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        }}
        dpr={[1, 1.5]}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          touchAction: 'none',
        }}
        onCreated={({ gl }) => {
          gl.setClearColor('#87CEEB');
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = 2; // PCFSoftShadowMap
        }}
      >
        <GameScene />
      </Canvas>
    </Suspense>
  );
}
