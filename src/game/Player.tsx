import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { LANE_WIDTH, LANE_POSITIONS, AnimState, GROUND_Y } from '@/lib/constants';

// Character proportions
const SKIN_COLOR = '#c68642';
const HAIR_COLOR = '#1a1008';
const SHIRT_BASE = '#4a6670';
const SHIRT_PATTERN = '#d4d4d4';
const PANTS_COLOR = '#f5f5dc';
const SHOE_COLOR = '#2a2a2a';
const GLASSES_COLOR = '#aaaaaa';
const BEARD_COLOR = '#1a1008';

export function Player() {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  
  // Animation refs
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  
  const targetX = useRef(0);
  const currentX = useRef(0);
  const runCycle = useRef(0);
  const slideScale = useRef(1);
  const hitTimer = useRef(0);

  // Materials
  const skinMat = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: SKIN_COLOR, roughness: 0.6, metalness: 0.05 
  }), []);
  const hairMat = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: HAIR_COLOR, roughness: 0.9, metalness: 0.0 
  }), []);
  const shirtMat = useMemo(() => {
    // Create a leaf pattern texture procedurally
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    
    // Base dark color
    ctx.fillStyle = '#3a5060';
    ctx.fillRect(0, 0, 256, 256);
    
    // Draw leaf patterns
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const size = 30 + Math.random() * 40;
      const angle = Math.random() * Math.PI;
      
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      
      // Leaf shape
      ctx.beginPath();
      ctx.moveTo(0, -size/2);
      ctx.bezierCurveTo(size/3, -size/3, size/3, size/3, 0, size/2);
      ctx.bezierCurveTo(-size/3, size/3, -size/3, -size/3, 0, -size/2);
      
      const gradient = ctx.createLinearGradient(-size/4, -size/2, size/4, size/2);
      gradient.addColorStop(0, '#8899aa');
      gradient.addColorStop(0.5, '#bbccdd');
      gradient.addColorStop(1, '#667788');
      ctx.fillStyle = gradient;
      ctx.fill();
      
      // Leaf vein
      ctx.beginPath();
      ctx.moveTo(0, -size/2);
      ctx.lineTo(0, size/2);
      ctx.strokeStyle = '#99aabb';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      
      ctx.restore();
    }
    
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.0 });
  }, []);
  const pantsMat = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: PANTS_COLOR, roughness: 0.5, metalness: 0.0 
  }), []);
  const shoeMat = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: SHOE_COLOR, roughness: 0.4, metalness: 0.1 
  }), []);
  const glassesMat = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: GLASSES_COLOR, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.7
  }), []);
  const beardMat = useMemo(() => new THREE.MeshStandardMaterial({ 
    color: BEARD_COLOR, roughness: 0.95, metalness: 0.0 
  }), []);

  useFrame((_, delta) => {
    if (!groupRef.current || !bodyRef.current) return;
    
    const state = useGameStore.getState();
    const { currentLane, playerY, isSliding, animState, speed, gameState } = state;
    
    // Target lane position
    targetX.current = LANE_POSITIONS[currentLane + 1];
    
    // Smooth lane transition
    const lerpSpeed = 10 * delta;
    currentX.current += (targetX.current - currentX.current) * Math.min(lerpSpeed, 1);
    
    groupRef.current.position.x = currentX.current;
    groupRef.current.position.y = playerY + GROUND_Y;
    
    // Sliding
    const targetSlideScale = isSliding ? 0.4 : 1;
    slideScale.current += (targetSlideScale - slideScale.current) * 8 * delta;
    bodyRef.current.scale.y = slideScale.current;
    bodyRef.current.position.y = isSliding ? -0.5 : 0;
    
    // Hit reaction
    if (animState === AnimState.HIT) {
      hitTimer.current += delta;
      bodyRef.current.rotation.x = Math.sin(hitTimer.current * 20) * 0.3;
      if (hitTimer.current > 0.5) {
        hitTimer.current = 0;
      }
    } else {
      hitTimer.current = 0;
      bodyRef.current.rotation.x = 0;
    }
    
    // Death animation
    if (animState === AnimState.DEATH) {
      bodyRef.current.rotation.x = Math.min(bodyRef.current.rotation.x + delta * 3, Math.PI / 2);
    }
    
    // Running animation
    if (animState === AnimState.RUNNING || animState === AnimState.JUMPING || animState === AnimState.FALLING) {
      const runSpeed = speed * 0.4;
      runCycle.current += delta * runSpeed;
      const cycle = runCycle.current;
      
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(cycle) * 0.8;
        rightLegRef.current.rotation.x = Math.sin(cycle + Math.PI) * 0.8;
      }
      
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = Math.sin(cycle + Math.PI) * 0.6;
        rightArmRef.current.rotation.x = Math.sin(cycle) * 0.6;
      }
      
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(cycle * 0.5) * 0.05;
      }
      
      if (torsoRef.current) {
        torsoRef.current.rotation.z = Math.sin(cycle) * 0.03;
      }
    } else if (animState === AnimState.IDLE) {
      // Idle breathing
      runCycle.current += delta * 2;
      if (torsoRef.current) {
        torsoRef.current.scale.y = 1 + Math.sin(runCycle.current) * 0.02;
      }
      // Reset limbs
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 0.9;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 0.9;
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 0.9;
      if (rightArmRef.current) rightArmRef.current.rotation.x *= 0.9;
    } else if (animState === AnimState.SLIDING) {
      // Arms forward during slide
      if (leftArmRef.current) leftArmRef.current.rotation.x = -1.2;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -1.2;
      if (leftLegRef.current) leftLegRef.current.rotation.x = 1.0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 1.0;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <group ref={bodyRef}>
        {/* Torso Group */}
        <group ref={torsoRef} position={[0, 1.1, 0]}>
          {/* Main torso */}
          <mesh material={shirtMat} castShadow>
            <boxGeometry args={[0.9, 0.7, 0.45]} />
          </mesh>
          {/* Upper torso / chest */}
          <mesh position={[0, 0.3, 0]} material={shirtMat} castShadow>
            <boxGeometry args={[0.95, 0.35, 0.48]} />
          </mesh>
          {/* Collar */}
          <mesh position={[0, 0.5, 0.1]} material={shirtMat}>
            <boxGeometry args={[0.4, 0.12, 0.2]} />
          </mesh>
          
          {/* Left arm */}
          <group ref={leftArmRef} position={[-0.58, 0.25, 0]}>
            {/* Upper arm */}
            <mesh position={[0, -0.2, 0]} material={shirtMat} castShadow>
              <boxGeometry args={[0.22, 0.35, 0.22]} />
            </mesh>
            {/* Lower arm (skin) */}
            <mesh position={[0, -0.5, 0]} material={skinMat} castShadow>
              <boxGeometry args={[0.18, 0.3, 0.18]} />
            </mesh>
            {/* Hand */}
            <mesh position={[0, -0.7, 0]} material={skinMat}>
              <boxGeometry args={[0.15, 0.12, 0.12]} />
            </mesh>
            {/* Watch */}
            <mesh position={[0.02, -0.42, 0.1]} material={glassesMat}>
              <boxGeometry args={[0.12, 0.06, 0.08]} />
            </mesh>
          </group>
          
          {/* Right arm */}
          <group ref={rightArmRef} position={[0.58, 0.25, 0]}>
            <mesh position={[0, -0.2, 0]} material={shirtMat} castShadow>
              <boxGeometry args={[0.22, 0.35, 0.22]} />
            </mesh>
            <mesh position={[0, -0.5, 0]} material={skinMat} castShadow>
              <boxGeometry args={[0.18, 0.3, 0.18]} />
            </mesh>
            <mesh position={[0, -0.7, 0]} material={skinMat}>
              <boxGeometry args={[0.15, 0.12, 0.12]} />
            </mesh>
          </group>
        </group>
        
        {/* Head group */}
        <group ref={headRef} position={[0, 2.0, 0]}>
          {/* Head */}
          <mesh material={skinMat} castShadow>
            <boxGeometry args={[0.55, 0.6, 0.55]} />
          </mesh>
          {/* Face - slightly lighter front */}
          <mesh position={[0, -0.02, 0.27]}>
            <planeGeometry args={[0.45, 0.48]} />
            <meshStandardMaterial color="#d4956b" roughness={0.6} />
          </mesh>
          
          {/* Hair - wavy dark hair, more volume */}
          <mesh position={[0, 0.28, -0.02]} material={hairMat} castShadow>
            <boxGeometry args={[0.62, 0.2, 0.62]} />
          </mesh>
          {/* Hair sides */}
          <mesh position={[-0.28, 0.15, 0]} material={hairMat}>
            <boxGeometry args={[0.1, 0.35, 0.55]} />
          </mesh>
          <mesh position={[0.28, 0.15, 0]} material={hairMat}>
            <boxGeometry args={[0.1, 0.35, 0.55]} />
          </mesh>
          {/* Hair top volume */}
          <mesh position={[0, 0.38, 0.05]} material={hairMat}>
            <boxGeometry args={[0.5, 0.12, 0.5]} />
          </mesh>
          {/* Wavy hair front */}
          <mesh position={[0, 0.3, 0.25]} material={hairMat}>
            <boxGeometry args={[0.45, 0.15, 0.15]} />
          </mesh>
          {/* Hair back */}
          <mesh position={[0, 0.1, -0.3]} material={hairMat}>
            <boxGeometry args={[0.58, 0.4, 0.08]} />
          </mesh>
          
          {/* Eyes */}
          <mesh position={[-0.12, 0.04, 0.28]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
          <mesh position={[0.12, 0.04, 0.28]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
          {/* Eye whites */}
          <mesh position={[-0.12, 0.04, 0.27]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color="white" />
          </mesh>
          <mesh position={[0.12, 0.04, 0.27]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color="white" />
          </mesh>
          
          {/* Eyebrows */}
          <mesh position={[-0.12, 0.13, 0.28]} material={hairMat}>
            <boxGeometry args={[0.12, 0.03, 0.02]} />
          </mesh>
          <mesh position={[0.12, 0.13, 0.28]} material={hairMat}>
            <boxGeometry args={[0.12, 0.03, 0.02]} />
          </mesh>
          
          {/* Glasses - rectangular frames */}
          {/* Left lens frame */}
          <mesh position={[-0.13, 0.06, 0.29]} material={glassesMat}>
            <boxGeometry args={[0.16, 0.11, 0.02]} />
          </mesh>
          {/* Right lens frame */}
          <mesh position={[0.13, 0.06, 0.29]} material={glassesMat}>
            <boxGeometry args={[0.16, 0.11, 0.02]} />
          </mesh>
          {/* Bridge */}
          <mesh position={[0, 0.06, 0.29]} material={glassesMat}>
            <boxGeometry args={[0.06, 0.02, 0.02]} />
          </mesh>
          {/* Left temple */}
          <mesh position={[-0.21, 0.06, 0.15]} material={glassesMat}>
            <boxGeometry args={[0.02, 0.02, 0.28]} />
          </mesh>
          {/* Right temple */}
          <mesh position={[0.21, 0.06, 0.15]} material={glassesMat}>
            <boxGeometry args={[0.02, 0.02, 0.28]} />
          </mesh>
          {/* Lens glass (transparent) */}
          <mesh position={[-0.13, 0.06, 0.285]}>
            <planeGeometry args={[0.13, 0.08]} />
            <meshStandardMaterial color="#aaddff" transparent opacity={0.15} />
          </mesh>
          <mesh position={[0.13, 0.06, 0.285]}>
            <planeGeometry args={[0.13, 0.08]} />
            <meshStandardMaterial color="#aaddff" transparent opacity={0.15} />
          </mesh>
          
          {/* Nose */}
          <mesh position={[0, -0.04, 0.3]} material={skinMat}>
            <boxGeometry args={[0.08, 0.1, 0.06]} />
          </mesh>
          
          {/* Mouth */}
          <mesh position={[0, -0.15, 0.28]}>
            <boxGeometry args={[0.14, 0.03, 0.02]} />
            <meshStandardMaterial color="#8B4513" />
          </mesh>
          
          {/* Beard area */}
          <mesh position={[0, -0.2, 0.2]} material={beardMat}>
            <boxGeometry args={[0.35, 0.12, 0.2]} />
          </mesh>
          {/* Beard sides */}
          <mesh position={[-0.18, -0.12, 0.18]} material={beardMat}>
            <boxGeometry args={[0.08, 0.15, 0.15]} />
          </mesh>
          <mesh position={[0.18, -0.12, 0.18]} material={beardMat}>
            <boxGeometry args={[0.08, 0.15, 0.15]} />
          </mesh>
          {/* Mustache */}
          <mesh position={[0, -0.1, 0.28]} material={beardMat}>
            <boxGeometry args={[0.2, 0.04, 0.04]} />
          </mesh>
          
          {/* Ears */}
          <mesh position={[-0.3, 0.0, 0]} material={skinMat}>
            <boxGeometry args={[0.06, 0.12, 0.08]} />
          </mesh>
          <mesh position={[0.3, 0.0, 0]} material={skinMat}>
            <boxGeometry args={[0.06, 0.12, 0.08]} />
          </mesh>
          
          {/* Neck */}
          <mesh position={[0, -0.38, 0]} material={skinMat}>
            <cylinderGeometry args={[0.1, 0.12, 0.15, 8]} />
          </mesh>
        </group>
        
        {/* Hips / belt area */}
        <mesh position={[0, 0.7, 0]} material={pantsMat} castShadow>
          <boxGeometry args={[0.85, 0.15, 0.42]} />
        </mesh>
        
        {/* Left leg */}
        <group ref={leftLegRef} position={[-0.2, 0.55, 0]}>
          {/* Upper leg */}
          <mesh position={[0, -0.22, 0]} material={pantsMat} castShadow>
            <boxGeometry args={[0.28, 0.4, 0.28]} />
          </mesh>
          {/* Lower leg */}
          <mesh position={[0, -0.55, 0]} material={pantsMat} castShadow>
            <boxGeometry args={[0.24, 0.3, 0.24]} />
          </mesh>
          {/* Shoe */}
          <mesh position={[0, -0.76, 0.05]} material={shoeMat} castShadow>
            <boxGeometry args={[0.24, 0.12, 0.34]} />
          </mesh>
        </group>
        
        {/* Right leg */}
        <group ref={rightLegRef} position={[0.2, 0.55, 0]}>
          <mesh position={[0, -0.22, 0]} material={pantsMat} castShadow>
            <boxGeometry args={[0.28, 0.4, 0.28]} />
          </mesh>
          <mesh position={[0, -0.55, 0]} material={pantsMat} castShadow>
            <boxGeometry args={[0.24, 0.3, 0.24]} />
          </mesh>
          <mesh position={[0, -0.76, 0.05]} material={shoeMat} castShadow>
            <boxGeometry args={[0.24, 0.12, 0.34]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
