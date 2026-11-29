import { useRef, useCallback, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { LANE_WIDTH, BARRIER_LOW_HEIGHT, BARRIER_HIGH_HEIGHT, COLORS, GameState } from '@/lib/constants';
import { Train } from './Train';

interface ObstacleData {
  id: number;
  type: 'train' | 'lowBarrier' | 'highBarrier' | 'barricade' | 'trackObject';
  lane: number;
  zPosition: number;
  isMoving: boolean;
  active: boolean;
  width: number;
  height: number;
  depth: number;
}

function LowBarrier({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, BARRIER_LOW_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[2.8, BARRIER_LOW_HEIGHT, 0.4]} />
        <meshStandardMaterial color={COLORS.barrier} roughness={0.5} />
      </mesh>
      <mesh position={[0, BARRIER_LOW_HEIGHT / 2, 0.21]}>
        <planeGeometry args={[2.8, BARRIER_LOW_HEIGHT]} />
        <meshStandardMaterial color="#FFAA00" />
      </mesh>
      <mesh position={[-1.2, BARRIER_LOW_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[0.15, BARRIER_LOW_HEIGHT, 0.15]} />
        <meshStandardMaterial color="#666666" metalness={0.5} />
      </mesh>
      <mesh position={[1.2, BARRIER_LOW_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[0.15, BARRIER_LOW_HEIGHT, 0.15]} />
        <meshStandardMaterial color="#666666" metalness={0.5} />
      </mesh>
    </group>
  );
}

function HighBarrier({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, BARRIER_HIGH_HEIGHT - 0.5, 0]} castShadow>
        <boxGeometry args={[3, 1.5, 0.3]} />
        <meshStandardMaterial color="#FF6600" roughness={0.5} />
      </mesh>
      <mesh position={[-1.3, BARRIER_HIGH_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[0.15, BARRIER_HIGH_HEIGHT, 0.15]} />
        <meshStandardMaterial color="#666666" metalness={0.5} />
      </mesh>
      <mesh position={[1.3, BARRIER_HIGH_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[0.15, BARRIER_HIGH_HEIGHT, 0.15]} />
        <meshStandardMaterial color="#666666" metalness={0.5} />
      </mesh>
    </group>
  );
}

function Barricade({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[2.5, 1.6, 0.5]} />
        <meshStandardMaterial color="#DD4444" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.0, 0.26]}>
        <planeGeometry args={[2, 0.8]} />
        <meshStandardMaterial color="white" />
      </mesh>
    </group>
  );
}

function TrackObject({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 1, 12]} />
        <meshStandardMaterial color="#8B4513" roughness={0.8} />
      </mesh>
    </group>
  );
}

// Render wrapper that positions obstacles based on distance
function ObstacleRenderer({ obstacle }: { obstacle: ObstacleData }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    const distance = useGameStore.getState().distance;
    const relZ = obstacle.zPosition - distance;
    groupRef.current.position.z = -relZ;
    groupRef.current.position.x = obstacle.lane * LANE_WIDTH;
    groupRef.current.visible = relZ > -10 && relZ < 120;
  });

  switch (obstacle.type) {
    case 'train':
      return (
        <group ref={groupRef}>
          <Train lane={0} zPosition={0} isMoving={obstacle.isMoving} moveSpeed={obstacle.isMoving ? 3 : 0} />
        </group>
      );
    case 'lowBarrier':
      return <group ref={groupRef}><LowBarrier position={[0, 0, 0]} /></group>;
    case 'highBarrier':
      return <group ref={groupRef}><HighBarrier position={[0, 0, 0]} /></group>;
    case 'barricade':
      return <group ref={groupRef}><Barricade position={[0, 0, 0]} /></group>;
    case 'trackObject':
      return <group ref={groupRef}><TrackObject position={[0, 0, 0]} /></group>;
    default:
      return null;
  }
}

export function Obstacles() {
  const obstacles = useRef<ObstacleData[]>([]);
  const nextId = useRef(0);
  const lastSpawnDistance = useRef(0);
  const [renderList, setRenderList] = useState<ObstacleData[]>([]);
  const updateTimer = useRef(0);

  const spawnObstacle = useCallback((distance: number) => {
    const types: ObstacleData['type'][] = ['train', 'lowBarrier', 'highBarrier', 'barricade', 'trackObject', 'train'];
    const type = types[Math.floor(Math.random() * types.length)];
    const lane = Math.floor(Math.random() * 3) - 1;

    let width = 2.8, height = 1.2, depth = 0.4;
    switch (type) {
      case 'train': width = 3.2; height = 4.5; depth = 12; break;
      case 'lowBarrier': width = 2.8; height = 1.2; depth = 0.4; break;
      case 'highBarrier': width = 3; height = 3.5; depth = 0.3; break;
      case 'barricade': width = 2.5; height = 1.6; depth = 0.5; break;
      case 'trackObject': width = 1; height = 1; depth = 1; break;
    }

    obstacles.current.push({
      id: nextId.current++,
      type, lane,
      zPosition: distance + 60 + Math.random() * 30,
      isMoving: type === 'train' && Math.random() > 0.5,
      active: true, width, height, depth,
    });

    // Second obstacle in different lane
    if (Math.random() > 0.4) {
      const lane2 = lane === 0 ? (Math.random() > 0.5 ? 1 : -1) : (lane === 1 ? (Math.random() > 0.5 ? 0 : -1) : (Math.random() > 0.5 ? 0 : 1));
      const type2 = types[Math.floor(Math.random() * types.length)];
      let w2 = 2.8, h2 = 1.2, d2 = 0.4;
      switch (type2) {
        case 'train': w2 = 3.2; h2 = 4.5; d2 = 12; break;
        case 'lowBarrier': w2 = 2.8; h2 = 1.2; d2 = 0.4; break;
        case 'highBarrier': w2 = 3; h2 = 3.5; d2 = 0.3; break;
        case 'barricade': w2 = 2.5; h2 = 1.6; d2 = 0.5; break;
        case 'trackObject': w2 = 1; h2 = 1; d2 = 1; break;
      }
      obstacles.current.push({
        id: nextId.current++,
        type: type2, lane: lane2,
        zPosition: obstacles.current[obstacles.current.length - 1].zPosition + Math.random() * 5,
        isMoving: type2 === 'train' && Math.random() > 0.7,
        active: true, width: w2, height: h2, depth: d2,
      });
    }
  }, []);

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.gameState !== GameState.PLAYING) return;

    const distance = state.distance;
    const speed = state.speed;
    const spawnInterval = Math.max(15, 30 - speed * 0.3);

    if (distance - lastSpawnDistance.current > spawnInterval) {
      spawnObstacle(distance);
      lastSpawnDistance.current = distance;
    }

    // Collision detection
    const playerLane = state.currentLane;
    const playerY = state.playerY;
    const isSliding = state.isSliding;
    const playerHeight = isSliding ? 0.5 : 1.8;
    const hasHoverboard = state.hasPowerUp('hoverboard' as any);

    obstacles.current.forEach(obs => {
      if (!obs.active) return;
      if (obs.zPosition < distance - 20) { obs.active = false; return; }

      const relativeZ = obs.zPosition - distance;
      if (relativeZ > -2 && relativeZ < 2 && obs.lane === playerLane) {
        const obsTop = obs.height;
        const playerBottom = playerY;
        const playerTop = playerY + playerHeight;

        if (playerBottom >= obsTop) return;
        if (obs.type === 'highBarrier' && playerTop < obsTop - 1.5) return;

        if (hasHoverboard) {
          state.removePowerUp('hoverboard' as any);
          obs.active = false;
          return;
        }

        state.resetNoHitDistance();
        state.gameOver();
      }
    });

    // Cleanup old obstacles
    obstacles.current = obstacles.current.filter(o => o.active || (o.zPosition - distance) > -10);

    // Update render list periodically (not every frame)
    updateTimer.current += delta;
    if (updateTimer.current > 0.1) {
      updateTimer.current = 0;
      const active = obstacles.current.filter(o => o.active);
      setRenderList([...active]);
    }
  });

  return (
    <group>
      {renderList.map((obs) => (
        <ObstacleRenderer key={obs.id} obstacle={obs} />
      ))}
    </group>
  );
}
