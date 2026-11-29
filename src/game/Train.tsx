import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, LANE_WIDTH, TRAIN_WIDTH, TRAIN_HEIGHT, TRAIN_LENGTH } from '@/lib/constants';

interface TrainProps {
  lane: number; // -1, 0, 1
  zPosition: number;
  color?: string;
  isMoving?: boolean;
  moveSpeed?: number;
}

function TrainCar({ color = COLORS.trainRed }: { color?: string }) {
  return (
    <group>
      {/* Main body */}
      <mesh position={[0, TRAIN_HEIGHT / 2, 0]} castShadow>
        <boxGeometry args={[TRAIN_WIDTH, TRAIN_HEIGHT, TRAIN_LENGTH]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.3} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, TRAIN_HEIGHT + 0.1, 0]} castShadow>
        <boxGeometry args={[TRAIN_WIDTH - 0.2, 0.2, TRAIN_LENGTH - 0.4]} />
        <meshStandardMaterial color="#555555" roughness={0.3} metalness={0.5} />
      </mesh>
      {/* Windows */}
      {Array.from({ length: 4 }).map((_, i) => (
        <group key={i}>
          <mesh position={[TRAIN_WIDTH / 2 + 0.01, TRAIN_HEIGHT * 0.65, -TRAIN_LENGTH / 2 + 2 + i * 2.5]}>
            <planeGeometry args={[0.01, 1.2]} />
            <meshStandardMaterial color="#88CCFF" emissive="#446688" emissiveIntensity={0.2} />
          </mesh>
          <mesh position={[-TRAIN_WIDTH / 2 - 0.01, TRAIN_HEIGHT * 0.65, -TRAIN_LENGTH / 2 + 2 + i * 2.5]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.01, 1.2]} />
            <meshStandardMaterial color="#88CCFF" emissive="#446688" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}
      {/* Front face */}
      <mesh position={[0, TRAIN_HEIGHT * 0.6, TRAIN_LENGTH / 2 + 0.01]}>
        <planeGeometry args={[TRAIN_WIDTH * 0.8, TRAIN_HEIGHT * 0.5]} />
        <meshStandardMaterial color="#88CCFF" emissive="#446688" emissiveIntensity={0.2} />
      </mesh>
      {/* Headlight */}
      <mesh position={[0, TRAIN_HEIGHT * 0.3, TRAIN_LENGTH / 2 + 0.1]}>
        <circleGeometry args={[0.15, 12]} />
        <meshStandardMaterial color="#FFFF88" emissive="#FFFF44" emissiveIntensity={1} />
      </mesh>
      {/* Wheels */}
      {[-1, 1].map((side) =>
        Array.from({ length: 4 }).map((_, i) => (
          <mesh
            key={`${side}-${i}`}
            position={[side * (TRAIN_WIDTH / 2 - 0.1), 0.2, -TRAIN_LENGTH / 2 + 1.5 + i * 3]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.2, 0.2, 0.08, 12]} />
            <meshStandardMaterial color="#333333" metalness={0.8} />
          </mesh>
        ))
      )}
      {/* Undercarriage */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[TRAIN_WIDTH - 0.6, 0.15, TRAIN_LENGTH - 1]} />
        <meshStandardMaterial color="#333333" />
      </mesh>
    </group>
  );
}

export function Train({ lane, zPosition, color, isMoving = false, moveSpeed = 5 }: TrainProps) {
  const groupRef = useRef<THREE.Group>(null);
  const x = lane * LANE_WIDTH;
  
  const trainColor = useMemo(() => {
    if (color) return color;
    const colors = [COLORS.trainRed, COLORS.trainBlue, COLORS.trainGreen, COLORS.trainYellow];
    return colors[Math.floor(Math.random() * colors.length)];
  }, [color]);

  useFrame((_, delta) => {
    if (!groupRef.current || !isMoving) return;
    groupRef.current.position.z += moveSpeed * delta;
  });

  return (
    <group ref={groupRef} position={[x, 0, -zPosition]}>
      <TrainCar color={trainColor} />
    </group>
  );
}
