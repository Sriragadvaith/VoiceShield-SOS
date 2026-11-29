import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { LANE_POSITIONS, CAMERA_OFFSET, CAMERA_LOOK_AHEAD, GameState } from '@/lib/constants';

export function CameraController() {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentPos = useRef(new THREE.Vector3(0, CAMERA_OFFSET.y, CAMERA_OFFSET.z));
  const currentLook = useRef(new THREE.Vector3(0, 1.5, -CAMERA_LOOK_AHEAD));
  const shakeTimer = useRef(0);
  const introPhase = useRef(0);

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    const { currentLane, playerY, gameState, animState } = state;
    
    const playerX = LANE_POSITIONS[currentLane + 1];
    
    if (gameState === GameState.MENU) {
      // Menu camera - slow orbit
      introPhase.current += delta * 0.3;
      const orbitRadius = 15;
      camera.position.set(
        Math.sin(introPhase.current) * orbitRadius,
        8 + Math.sin(introPhase.current * 0.5) * 2,
        Math.cos(introPhase.current) * orbitRadius
      );
      camera.lookAt(0, 2, 0);
      return;
    }
    
    if (gameState === GameState.GAME_OVER) {
      // Game over - zoom out and orbit slowly
      introPhase.current += delta * 0.5;
      const radius = 8;
      targetPos.current.set(
        playerX + Math.sin(introPhase.current) * radius,
        4 + playerY,
        Math.cos(introPhase.current) * radius
      );
      currentPos.current.lerp(targetPos.current, delta * 2);
      camera.position.copy(currentPos.current);
      camera.lookAt(playerX, 1 + playerY, 0);
      return;
    }
    
    // Gameplay camera
    const jumpOffset = playerY * 0.3;
    
    targetPos.current.set(
      playerX * 0.3 + CAMERA_OFFSET.x,
      CAMERA_OFFSET.y + jumpOffset,
      CAMERA_OFFSET.z
    );
    
    targetLook.current.set(
      playerX * 0.5,
      1.5 + playerY * 0.5,
      -CAMERA_LOOK_AHEAD
    );
    
    // Collision shake
    if (animState === 'hit') {
      shakeTimer.current = 0.3;
    }
    if (shakeTimer.current > 0) {
      shakeTimer.current -= delta;
      const shakeIntensity = shakeTimer.current * 2;
      targetPos.current.x += (Math.random() - 0.5) * shakeIntensity;
      targetPos.current.y += (Math.random() - 0.5) * shakeIntensity * 0.5;
    }
    
    // Smooth camera follow
    const smoothSpeed = gameState === GameState.PLAYING ? 5 : 2;
    currentPos.current.lerp(targetPos.current, smoothSpeed * delta);
    currentLook.current.lerp(targetLook.current, smoothSpeed * delta);
    
    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}
