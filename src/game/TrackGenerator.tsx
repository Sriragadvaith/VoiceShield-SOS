import { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { SEGMENT_LENGTH, VISIBLE_SEGMENTS, LANE_WIDTH, COLORS, GameState } from '@/lib/constants';

interface TrackSegment {
  id: number;
  zPosition: number;
  type: 'straight' | 'station' | 'bridge' | 'tunnel';
}

function createRailGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0);
  shape.lineTo(0.04, 0);
  shape.lineTo(0.04, 0.08);
  shape.lineTo(0.03, 0.1);
  shape.lineTo(-0.03, 0.1);
  shape.lineTo(-0.04, 0.08);
  shape.closePath();
  
  const extrudeSettings = { depth: SEGMENT_LENGTH, bevelEnabled: false };
  return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

// Rail tie (sleeper)
function RailTie({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={[LANE_WIDTH * 3 + 2, 0.08, 0.25]} />
      <meshStandardMaterial color={COLORS.railTie} roughness={0.9} />
    </mesh>
  );
}

// Single rail track pair
function RailPair({ x, z, length }: { x: number; z: number; length: number }) {
  return (
    <group position={[x, 0.01, z]}>
      {/* Left rail */}
      <mesh position={[-0.7, 0.04, -length / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.08, length, 0.1]} />
        <meshStandardMaterial color={COLORS.rail} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Right rail */}
      <mesh position={[0.7, 0.04, -length / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.08, length, 0.1]} />
        <meshStandardMaterial color={COLORS.rail} metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

// Ground segment
function GroundSegment({ z }: { z: number }) {
  return (
    <group position={[0, 0, z]}>
      {/* Main track ground */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[LANE_WIDTH * 3 + 4, 0.1, SEGMENT_LENGTH]} />
        <meshStandardMaterial color="#555555" roughness={0.9} />
      </mesh>
      {/* Gravel bed */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[LANE_WIDTH * 3 + 2, 0.04, SEGMENT_LENGTH]} />
        <meshStandardMaterial color="#777777" roughness={1} />
      </mesh>
      {/* Side grass left */}
      <mesh position={[-LANE_WIDTH * 2 - 2, -0.05, 0]} receiveShadow>
        <boxGeometry args={[8, 0.1, SEGMENT_LENGTH]} />
        <meshStandardMaterial color={COLORS.grass} roughness={0.95} />
      </mesh>
      {/* Side grass right */}
      <mesh position={[LANE_WIDTH * 2 + 2, -0.05, 0]} receiveShadow>
        <boxGeometry args={[8, 0.1, SEGMENT_LENGTH]} />
        <meshStandardMaterial color={COLORS.grass} roughness={0.95} />
      </mesh>
    </group>
  );
}

// Building (procedural)
function Building({ position, width, height, depth, color }: { 
  position: [number, number, number]; 
  width: number; 
  height: number; 
  depth: number; 
  color: string;
}) {
  const windowRows = Math.floor(height / 1.5);
  const windowCols = Math.floor(width / 1.2);
  
  const windowStates = useMemo(() => {
    const states: boolean[] = [];
    for (let i = 0; i < windowRows * windowCols; i++) {
      states.push(Math.random() > 0.3);
    }
    return states;
  }, [windowRows, windowCols]);
  
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, height / 2 + 0.1, 0]} castShadow>
        <boxGeometry args={[width + 0.2, 0.2, depth + 0.2]} />
        <meshStandardMaterial color="#333333" roughness={0.5} />
      </mesh>
      {/* Windows (front face) */}
      {Array.from({ length: windowRows }).map((_, row) =>
        Array.from({ length: windowCols }).map((_, col) => {
          const lit = windowStates[row * windowCols + col];
          return (
            <mesh
              key={`w-${row}-${col}`}
              position={[
                -width / 2 + 0.8 + col * 1.2,
                -height / 2 + 1 + row * 1.5,
                depth / 2 + 0.01,
              ]}
            >
              <planeGeometry args={[0.6, 0.8]} />
              <meshStandardMaterial
                color={lit ? '#FFEE88' : '#334455'}
                emissive={lit ? '#FFEE44' : '#000000'}
                emissiveIntensity={0.3}
              />
            </mesh>
          );
        })
      )}
    </group>
  );
}

// Street light
function StreetLight({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Pole */}
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 4, 8]} />
        <meshStandardMaterial color="#444444" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Arm */}
      <mesh position={[0.4, 3.8, 0]} castShadow>
        <boxGeometry args={[0.8, 0.06, 0.06]} />
        <meshStandardMaterial color="#444444" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Light */}
      <mesh position={[0.7, 3.7, 0]}>
        <boxGeometry args={[0.3, 0.1, 0.15]} />
        <meshStandardMaterial color="#FFFFCC" emissive="#FFFF88" emissiveIntensity={0.5} />
      </mesh>
      {/* Light glow */}
      <pointLight position={[0.7, 3.5, 0]} color="#FFFF88" intensity={2} distance={8} />
    </group>
  );
}

// Tree
function Tree({ position }: { position: [number, number, number] }) {
  const height = useMemo(() => 3 + Math.random() * 3, []);
  return (
    <group position={position}>
      {/* Trunk */}
      <mesh position={[0, height * 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, height * 0.6, 6]} />
        <meshStandardMaterial color="#4a3520" roughness={0.9} />
      </mesh>
      {/* Foliage layers */}
      <mesh position={[0, height * 0.65, 0]} castShadow>
        <coneGeometry args={[1.2, height * 0.4, 6]} />
        <meshStandardMaterial color="#2d5a1e" roughness={0.8} />
      </mesh>
      <mesh position={[0, height * 0.8, 0]} castShadow>
        <coneGeometry args={[0.9, height * 0.3, 6]} />
        <meshStandardMaterial color="#3a7a28" roughness={0.8} />
      </mesh>
      <mesh position={[0, height * 0.92, 0]} castShadow>
        <coneGeometry args={[0.6, height * 0.2, 6]} />
        <meshStandardMaterial color="#48922e" roughness={0.8} />
      </mesh>
    </group>
  );
}

// Railway signal
function RailwaySignal({ position, isGreen }: { position: [number, number, number]; isGreen: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 4, 6]} />
        <meshStandardMaterial color="#333333" metalness={0.7} />
      </mesh>
      <mesh position={[0, 3.8, 0]}>
        <boxGeometry args={[0.3, 0.6, 0.15]} />
        <meshStandardMaterial color="#222222" />
      </mesh>
      {/* Red light */}
      <mesh position={[0, 4.0, 0.08]}>
        <circleGeometry args={[0.06, 12]} />
        <meshStandardMaterial
          color={isGreen ? '#330000' : '#FF0000'}
          emissive={isGreen ? '#000000' : '#FF0000'}
          emissiveIntensity={isGreen ? 0 : 1}
        />
      </mesh>
      {/* Green light */}
      <mesh position={[0, 3.7, 0.08]}>
        <circleGeometry args={[0.06, 12]} />
        <meshStandardMaterial
          color={isGreen ? '#00FF00' : '#003300'}
          emissive={isGreen ? '#00FF00' : '#000000'}
          emissiveIntensity={isGreen ? 1 : 0}
        />
      </mesh>
    </group>
  );
}

// Railway barrier
function RailwayBarrier({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.15, 1, 0.15]} />
        <meshStandardMaterial color="#333333" />
      </mesh>
      <mesh position={[1.5, 0.9, 0]} castShadow>
        <boxGeometry args={[3, 0.1, 0.05]} />
        <meshStandardMaterial color="#FF4444" />
      </mesh>
      <mesh position={[1.0, 0.9, 0]}>
        <boxGeometry args={[0.5, 0.08, 0.04]} />
        <meshStandardMaterial color="white" />
      </mesh>
      <mesh position={[2.0, 0.9, 0]}>
        <boxGeometry args={[0.5, 0.08, 0.04]} />
        <meshStandardMaterial color="white" />
      </mesh>
    </group>
  );
}

// Station platform
function StationPlatform({ z }: { z: number }) {
  return (
    <group position={[LANE_WIDTH * 2 + 3, 0, z]}>
      {/* Platform base */}
      <mesh position={[0, 0.4, 0]} receiveShadow castShadow>
        <boxGeometry args={[4, 0.8, SEGMENT_LENGTH * 0.8]} />
        <meshStandardMaterial color={COLORS.platform} roughness={0.8} />
      </mesh>
      {/* Platform edge yellow line */}
      <mesh position={[-2, 0.81, 0]}>
        <boxGeometry args={[0.3, 0.02, SEGMENT_LENGTH * 0.8]} />
        <meshStandardMaterial color="#FFD700" />
      </mesh>
      {/* Shelter posts */}
      {[-8, -4, 0, 4, 8].map((pz, i) => (
        <mesh key={i} position={[0, 2.5, pz]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 4, 6]} />
          <meshStandardMaterial color="#666666" metalness={0.6} />
        </mesh>
      ))}
      {/* Shelter roof */}
      <mesh position={[0, 4.5, 0]} castShadow>
        <boxGeometry args={[3.5, 0.1, 20]} />
        <meshStandardMaterial color="#334455" metalness={0.3} />
      </mesh>
      {/* Bench */}
      <mesh position={[1, 1.2, -3]} castShadow>
        <boxGeometry args={[1.5, 0.1, 0.5]} />
        <meshStandardMaterial color="#8B4513" roughness={0.9} />
      </mesh>
      <mesh position={[1, 1.2, 3]} castShadow>
        <boxGeometry args={[1.5, 0.1, 0.5]} />
        <meshStandardMaterial color="#8B4513" roughness={0.9} />
      </mesh>
    </group>
  );
}

// Tunnel
function Tunnel({ z }: { z: number }) {
  const tunnelLength = SEGMENT_LENGTH;
  return (
    <group position={[0, 0, z]}>
      {/* Tunnel walls */}
      <mesh position={[-LANE_WIDTH * 2, 2.5, 0]} castShadow>
        <boxGeometry args={[0.5, 5, tunnelLength]} />
        <meshStandardMaterial color="#554433" roughness={0.9} />
      </mesh>
      <mesh position={[LANE_WIDTH * 2, 2.5, 0]} castShadow>
        <boxGeometry args={[0.5, 5, tunnelLength]} />
        <meshStandardMaterial color="#554433" roughness={0.9} />
      </mesh>
      {/* Tunnel ceiling */}
      <mesh position={[0, 5, 0]} castShadow>
        <boxGeometry args={[LANE_WIDTH * 4 + 1, 0.5, tunnelLength]} />
        <meshStandardMaterial color="#443322" roughness={0.9} />
      </mesh>
      {/* Tunnel entrance arch */}
      <mesh position={[0, 2.5, tunnelLength / 2]} castShadow>
        <boxGeometry args={[LANE_WIDTH * 4 + 2, 5.5, 0.8]} />
        <meshStandardMaterial color="#665544" roughness={0.8} />
      </mesh>
      {/* Entrance hole */}
      <mesh position={[0, 2.5, tunnelLength / 2 + 0.01]}>
        <boxGeometry args={[LANE_WIDTH * 4 - 0.5, 4.5, 0.5]} />
        <meshStandardMaterial color="#111111" />
      </mesh>
      {/* Lights inside tunnel */}
      {Array.from({ length: 5 }).map((_, i) => (
        <pointLight
          key={i}
          position={[0, 4.5, -tunnelLength / 2 + (i + 1) * (tunnelLength / 6)]}
          color="#FFAA44"
          intensity={3}
          distance={12}
        />
      ))}
    </group>
  );
}

// Bridge
function Bridge({ z }: { z: number }) {
  return (
    <group position={[0, 0, z]}>
      {/* Bridge deck */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[LANE_WIDTH * 3 + 4, 0.3, SEGMENT_LENGTH]} />
        <meshStandardMaterial color="#888888" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Side railings */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (LANE_WIDTH * 1.5 + 2), 0, 0]}>
          {/* Railing posts */}
          {Array.from({ length: 12 }).map((_, i) => (
            <mesh key={i} position={[0, 0.6, -SEGMENT_LENGTH / 2 + i * 5]} castShadow>
              <boxGeometry args={[0.1, 1.2, 0.1]} />
              <meshStandardMaterial color="#CC4444" metalness={0.5} />
            </mesh>
          ))}
          {/* Railing bar */}
          <mesh position={[0, 1.1, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, SEGMENT_LENGTH]} />
            <meshStandardMaterial color="#CC4444" metalness={0.5} />
          </mesh>
        </group>
      ))}
      {/* Bridge supports underneath */}
      {[-12, 0, 12].map((pz, i) => (
        <group key={i} position={[0, -2, pz]}>
          <mesh castShadow>
            <boxGeometry args={[LANE_WIDTH * 3 + 2, 0.5, 2]} />
            <meshStandardMaterial color="#777777" />
          </mesh>
          <mesh position={[-4, -1.5, 0]} castShadow>
            <boxGeometry args={[1, 3, 1.5]} />
            <meshStandardMaterial color="#666666" />
          </mesh>
          <mesh position={[4, -1.5, 0]} castShadow>
            <boxGeometry args={[1, 3, 1.5]} />
            <meshStandardMaterial color="#666666" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Skyline building (far background)
function SkylineBuilding({ position, width, height, shade }: { position: [number, number, number]; width: number; height: number; shade: number }) {
  return (
    <mesh position={position}>
      <boxGeometry args={[width, height, width * 0.6]} />
      <meshStandardMaterial color={`hsl(220, 15%, ${20 + shade * 15}%)`} />
    </mesh>
  );
}

// Complete track segment with scenery
function TrackSegmentComponent({ segment }: { segment: TrackSegment }) {
  const z = segment.zPosition;
  const segId = segment.id;
  
  // Use deterministic random based on segment id
  const seededRandom = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  const hasPlatform = segment.type === 'station';
  const isTunnel = segment.type === 'tunnel';
  const isBridge = segment.type === 'bridge';

  return (
    <group>
      <GroundSegment z={0} />
      
      {/* Rails for each lane */}
      {[-LANE_WIDTH, 0, LANE_WIDTH].map((lx, i) => (
        <RailPair key={i} x={lx} z={0} length={SEGMENT_LENGTH} />
      ))}
      
      {/* Rail ties */}
      {Array.from({ length: Math.floor(SEGMENT_LENGTH / 1.5) }).map((_, i) => (
        <RailTie key={i} position={[0, 0, -SEGMENT_LENGTH / 2 + i * 1.5 + 0.75]} />
      ))}
      
      {/* Segment-specific features */}
      {hasPlatform && <StationPlatform z={0} />}
      {isTunnel && <Tunnel z={0} />}
      {isBridge && <Bridge z={0} />}
      
      {/* Trees (skip in tunnels) */}
      {!isTunnel && Array.from({ length: 4 }).map((_, i) => {
        const side = seededRandom(segId * 100 + i) > 0.5 ? 1 : -1;
        const tx = side * (LANE_WIDTH * 2 + 4 + seededRandom(segId * 100 + i + 50) * 6);
        const tz = -SEGMENT_LENGTH / 2 + seededRandom(segId * 100 + i + 25) * SEGMENT_LENGTH;
        return <Tree key={i} position={[tx, 0, tz]} />;
      })}
      
      {/* Street lights */}
      {!isTunnel && Array.from({ length: 2 }).map((_, i) => {
        const side = i === 0 ? -1 : 1;
        const lz = -SEGMENT_LENGTH / 4 + i * SEGMENT_LENGTH / 2;
        return (
          <StreetLight 
            key={i} 
            position={[side * (LANE_WIDTH * 2 + 1.5), 0, lz]} 
          />
        );
      })}
      
      {/* Railway signals (occasional) */}
      {seededRandom(segId * 77) > 0.6 && (
        <RailwaySignal 
          position={[LANE_WIDTH * 2 + 1, 0, -SEGMENT_LENGTH / 3]} 
          isGreen={seededRandom(segId * 88) > 0.5} 
        />
      )}
      
      {/* Railway barriers (occasional) */}
      {seededRandom(segId * 55) > 0.7 && !isTunnel && (
        <RailwayBarrier 
          position={[-LANE_WIDTH * 2 - 1, 0, seededRandom(segId * 66) * SEGMENT_LENGTH - SEGMENT_LENGTH / 2]} 
        />
      )}
      
      {/* Buildings (sides) */}
      {!isTunnel && !isBridge && Array.from({ length: 3 }).map((_, i) => {
        const side = seededRandom(segId * 200 + i) > 0.5 ? 1 : -1;
        const bx = side * (LANE_WIDTH * 2 + 10 + seededRandom(segId * 200 + i + 100) * 8);
        const bz = -SEGMENT_LENGTH / 2 + seededRandom(segId * 200 + i + 50) * SEGMENT_LENGTH;
        const bw = 3 + seededRandom(segId * 200 + i + 75) * 5;
        const bh = 5 + seededRandom(segId * 200 + i + 125) * 15;
        const bd = 3 + seededRandom(segId * 200 + i + 150) * 4;
        const colors = ['#556677', '#667788', '#445566', '#778899', '#5a6a7a'];
        const bc = colors[Math.floor(seededRandom(segId * 200 + i + 175) * colors.length)];
        return (
          <Building 
            key={i} 
            position={[bx, bh / 2, bz]} 
            width={bw} 
            height={bh} 
            depth={bd}
            color={bc}
          />
        );
      })}
    </group>
  );
}

// Distant skyline (static background)
function Skyline() {
  const buildings = useMemo(() => {
    const result: { x: number; z: number; w: number; h: number; shade: number }[] = [];
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      const radius = 80 + Math.random() * 40;
      result.push({
        x: Math.sin(angle) * radius,
        z: Math.cos(angle) * radius,
        w: 4 + Math.random() * 8,
        h: 10 + Math.random() * 40,
        shade: Math.random(),
      });
    }
    return result;
  }, []);

  return (
    <group>
      {buildings.map((b, i) => (
        <SkylineBuilding 
          key={i} 
          position={[b.x, b.h / 2, b.z]} 
          width={b.w} 
          height={b.h}
          shade={b.shade}
        />
      ))}
    </group>
  );
}

// Environment particles
function EnvironmentParticles() {
  const particlesRef = useRef<THREE.Points>(null);
  const count = 200;
  
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = Math.random() * 15;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    return pos;
  }, []);

  useFrame((_, delta) => {
    if (!particlesRef.current) return;
    const pos = particlesRef.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      pos.setY(i, y - delta * 2);
      if (y < 0) {
        pos.setY(i, 15);
        pos.setX(i, (Math.random() - 0.5) * 60);
      }
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.05} transparent opacity={0.4} sizeAttenuation />
    </points>
  );
}

// Wrapper that moves with player distance
function MovingSegment({ segment }: { segment: TrackSegment }) {
  const ref = useRef<THREE.Group>(null);
  const segRef = useRef(segment);
  segRef.current = segment;

  useFrame(() => {
    if (!ref.current) return;
    const distance = useGameStore.getState().distance;
    ref.current.position.z = -(segRef.current.zPosition - distance);
  });

  return (
    <group ref={ref}>
      <TrackSegmentComponent segment={segment} />
    </group>
  );
}

// Main TrackGenerator component
export function TrackGenerator() {
  const segments = useRef<TrackSegment[]>([]);
  const nextSegmentId = useRef(0);
  const groupRef = useRef<THREE.Group>(null);
  const [segList, setSegList] = useState<TrackSegment[]>([]);

  // Initialize segments
  useEffect(() => {
    segments.current = [];
    for (let i = 0; i < VISIBLE_SEGMENTS; i++) {
      const types: TrackSegment['type'][] = ['straight', 'straight', 'straight', 'station', 'straight', 'bridge', 'straight', 'tunnel'];
      segments.current.push({
        id: nextSegmentId.current++,
        zPosition: i * SEGMENT_LENGTH,
        type: types[i % types.length],
      });
    }
    setSegList([...segments.current]);
  }, []);

  useFrame(() => {
    const state = useGameStore.getState();
    if (state.gameState !== GameState.PLAYING) return;
    
    const distance = state.distance;
    let changed = false;
    
    // Recycle segments that are behind the player
    segments.current.forEach((seg) => {
      if (distance - seg.zPosition > SEGMENT_LENGTH * 2) {
        const maxZ = Math.max(...segments.current.map(s => s.zPosition));
        const typeOptions: TrackSegment['type'][] = ['straight', 'straight', 'station', 'straight', 'bridge', 'straight', 'tunnel', 'straight'];
        seg.zPosition = maxZ + SEGMENT_LENGTH;
        seg.id = nextSegmentId.current++;
        seg.type = typeOptions[seg.id % typeOptions.length];
        changed = true;
      }
    });

    if (changed) {
      setSegList([...segments.current]);
    }
  });

  return (
    <group ref={groupRef}>
      <Skyline />
      <EnvironmentParticles />
      {segList.map((seg) => (
        <MovingSegment key={seg.id} segment={seg} />
      ))}
    </group>
  );
}
