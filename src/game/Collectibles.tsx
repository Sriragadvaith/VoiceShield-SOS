import { useRef, useCallback, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { LANE_WIDTH, COIN_RADIUS, COLORS, GameState, PowerUpType } from '@/lib/constants';
import { audioManager } from '@/lib/assets';

interface CoinData {
  id: number;
  lane: number;
  zPosition: number;
  yPosition: number;
  collected: boolean;
}

interface PowerUpData {
  id: number;
  type: PowerUpType;
  lane: number;
  zPosition: number;
  collected: boolean;
}

function CoinMesh({ coinData }: { coinData: CoinData }) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const distance = useGameStore.getState().distance;
    const relZ = coinData.zPosition - distance;
    ref.current.position.set(
      coinData.lane * LANE_WIDTH,
      coinData.yPosition,
      -relZ
    );
    ref.current.rotation.y = state.clock.elapsedTime * 3;
    ref.current.visible = relZ > -5 && relZ < 100 && !coinData.collected;
  });

  return (
    <group ref={ref}>
      <mesh castShadow>
        <cylinderGeometry args={[COIN_RADIUS, COIN_RADIUS, 0.08, 16]} />
        <meshStandardMaterial
          color={COLORS.gold}
          emissive={COLORS.coinGlow}
          emissiveIntensity={0.3}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[COIN_RADIUS * 0.3, COIN_RADIUS * 0.5, 5]} />
        <meshStandardMaterial color="#FFB800" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
}

function PowerUpMesh({ puData }: { puData: PowerUpData }) {
  const ref = useRef<THREE.Group>(null);

  const colors: Record<PowerUpType, string> = {
    [PowerUpType.MAGNET]: '#FF4488',
    [PowerUpType.JETPACK]: '#44AAFF',
    [PowerUpType.SUPER_SNEAKERS]: '#44FF44',
    [PowerUpType.MULTIPLIER]: '#FFD700',
    [PowerUpType.HOVERBOARD]: '#AA44FF',
  };
  const iconColor = colors[puData.type] || '#FFFFFF';

  useFrame((state) => {
    if (!ref.current) return;
    const distance = useGameStore.getState().distance;
    const relZ = puData.zPosition - distance;
    ref.current.position.set(puData.lane * LANE_WIDTH, 1.5, -relZ);
    ref.current.rotation.y = state.clock.elapsedTime * 2;
    ref.current.visible = relZ > -5 && relZ < 100 && !puData.collected;
  });

  return (
    <group ref={ref} rotation={[0, 0, Math.PI / 6]}>
      <mesh>
        <sphereGeometry args={[0.7, 16, 16]} />
        <meshStandardMaterial
          color={iconColor}
          transparent
          opacity={0.15}
          emissive={iconColor}
          emissiveIntensity={0.5}
        />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial
          color={iconColor}
          emissive={iconColor}
          emissiveIntensity={0.4}
          metalness={0.6}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function Collectibles() {
  const coins = useRef<CoinData[]>([]);
  const powerUps = useRef<PowerUpData[]>([]);
  const nextId = useRef(0);
  const lastSpawnDistance = useRef(0);
  const [renderCoins, setRenderCoins] = useState<CoinData[]>([]);
  const [renderPowerUps, setRenderPowerUps] = useState<PowerUpData[]>([]);
  const updateTimer = useRef(0);

  const spawnCoins = useCallback((distance: number) => {
    const lane = Math.floor(Math.random() * 3) - 1;
    const count = 5 + Math.floor(Math.random() * 8);
    const startZ = distance + 50 + Math.random() * 30;
    const isArc = Math.random() > 0.5;

    for (let i = 0; i < count; i++) {
      const y = isArc
        ? 1 + Math.sin((i / count) * Math.PI) * 3
        : 1;

      coins.current.push({
        id: nextId.current++,
        lane: lane,
        zPosition: startZ + i * 2,
        yPosition: y,
        collected: false,
      });
    }

    if (Math.random() > 0.7) {
      const puTypes = Object.values(PowerUpType);
      const puType = puTypes[Math.floor(Math.random() * puTypes.length)];
      powerUps.current.push({
        id: nextId.current++,
        type: puType,
        lane: Math.floor(Math.random() * 3) - 1,
        zPosition: startZ + count * 2 + 5,
        collected: false,
      });
    }
  }, []);

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== GameState.PLAYING) return;

    const distance = state.distance;

    if (distance - lastSpawnDistance.current > 20) {
      spawnCoins(distance);
      lastSpawnDistance.current = distance;
    }

    const hasMagnet = state.hasPowerUp(PowerUpType.MAGNET);
    const playerLane = state.currentLane;
    const playerY = state.playerY;

    coins.current.forEach(coin => {
      if (coin.collected) return;
      const relZ = coin.zPosition - distance;

      if (relZ < -10) { coin.collected = true; return; }

      if (hasMagnet && relZ > -5 && relZ < 8) {
        coin.lane = playerLane;
        coin.yPosition = 1 + playerY;
      }

      if (Math.abs(relZ) < 1.5 && coin.lane === playerLane && Math.abs(coin.yPosition - (playerY + 1)) < 1.5) {
        coin.collected = true;
        state.collectCoin();
        audioManager.play('coin');
      }
    });

    powerUps.current.forEach(pu => {
      if (pu.collected) return;
      const relZ = pu.zPosition - distance;
      if (relZ < -10) { pu.collected = true; return; }
      if (Math.abs(relZ) < 2 && pu.lane === playerLane && playerY < 3) {
        pu.collected = true;
        state.addPowerUp(pu.type);
        audioManager.play('powerup');
      }
    });

    // Cleanup
    coins.current = coins.current.filter(c => !c.collected || (c.zPosition - distance) > -5);
    powerUps.current = powerUps.current.filter(p => !p.collected || (p.zPosition - distance) > -5);

    // Update render lists periodically
    updateTimer.current += delta;
    if (updateTimer.current > 0.15) {
      updateTimer.current = 0;
      setRenderCoins(coins.current.filter(c => !c.collected).slice(0, 40));
      setRenderPowerUps(powerUps.current.filter(p => !p.collected));
    }
  });

  return (
    <group>
      {renderCoins.map(coin => (
        <CoinMesh key={coin.id} coinData={coin} />
      ))}
      {renderPowerUps.map(pu => (
        <PowerUpMesh key={pu.id} puData={pu} />
      ))}
    </group>
  );
}
