import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function NPCs() {
  const groupRef = useRef<THREE.Group>(null);

  const npcData = useMemo(() => {
    const result: { x: number; z: number; speed: number; dir: number }[] = [];
    for (let i = 0; i < 8; i++) {
      result.push({
        x: (Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 10),
        z: (Math.random() - 0.5) * 80,
        speed: 0.5 + Math.random() * 1.5,
        dir: Math.random() * Math.PI * 2,
      });
    }
    return result;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    npcData.forEach((npc, i) => {
      npc.z += Math.cos(npc.dir) * npc.speed * delta;
      npc.x += Math.sin(npc.dir) * npc.speed * delta * 0.3;
      if (npc.z > 50) npc.z = -50;
      if (npc.z < -50) npc.z = 50;
      const child = groupRef.current!.children[i];
      if (child) {
        child.position.set(npc.x, 0, npc.z);
        child.rotation.y = npc.dir;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {npcData.map((npc, i) => (
        <group key={i} position={[npc.x, 0, npc.z]} rotation={[0, npc.dir, 0]}>
          {/* Body */}
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[0.3, 0.5, 0.2]} />
            <meshStandardMaterial color={`hsl(${i * 45}, 50%, 50%)`} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.15, 0]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color="#c68642" />
          </mesh>
          {/* Legs */}
          <mesh position={[-0.08, 0.25, 0]}>
            <boxGeometry args={[0.12, 0.5, 0.12]} />
            <meshStandardMaterial color="#333366" />
          </mesh>
          <mesh position={[0.08, 0.25, 0]}>
            <boxGeometry args={[0.12, 0.5, 0.12]} />
            <meshStandardMaterial color="#333366" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
