import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { buildCollegeCampus, type CollisionBox } from './campusBuilder';
import { build3DCharacter, type RiggedCharacter } from './characterBuilder';
import { buildVehicles, type InteractiveVehicle } from './vehicles';
import { buildNPCs, type InteractiveNPC } from './npcs';
import { soundEngine } from './audio';
import type { GameMode, Mission, NPCData } from './types';

interface FriendverseGameProps {
  onClose: () => void;
}

export const FriendverseGame: React.FC<FriendverseGameProps> = ({ onClose }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Game UI States
  const [gameMode, setGameMode] = useState<GameMode>('INTRO_FADE');
  const [introStep, setIntroStep] = useState<number>(0);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [activeMissions, setActiveMissions] = useState<Mission[]>([]);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [currentDialogue, setCurrentDialogue] = useState<{
    npc: NPCData;
    text: string;
    index: number;
  } | null>(null);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [vehicleSpeed, setVehicleSpeed] = useState<number>(0);
  const [missionNotification, setMissionNotification] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState<boolean>(false);

  // References to keep game loop performant without React rerender lag
  const stateRef = useRef({
    mode: 'INTRO_FADE' as GameMode,
    camera: null as THREE.PerspectiveCamera | null,
    renderer: null as THREE.WebGLRenderer | null,
    scene: null as THREE.Scene | null,
    character: null as RiggedCharacter | null,
    vehicles: [] as InteractiveVehicle[],
    npcs: [] as InteractiveNPC[],
    collisionBoxes: [] as CollisionBox[],
    fountainWater: null as THREE.Mesh | null,
    dustParticles: null as THREE.Points | null,
    currentVehicle: null as InteractiveVehicle | null,
    activeNPC: null as InteractiveNPC | null,

    // Controls state
    keys: {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
      interact: false,
      handbrake: false,
    },
    // Mobile touch
    touchMove: { x: 0, y: 0 },

    // Player position & physics
    playerPos: new THREE.Vector3(0, 0, 8),
    playerVelocity: new THREE.Vector3(),
    playerRotY: 0,
    isGrounded: true,
    isJumping: false,
    jumpTimer: 0,

    // Third-person Camera
    cameraYaw: 0,
    cameraPitch: 0.28,
    cameraDistance: 6.5,
    isPointerLocked: false,
    isMouseDown: false,
    lastMouseX: 0,
    lastMouseY: 0,

    // Cinematic Intro Timers
    introElapsed: 0,
  });

  const notifyMission = useCallback((msg: string) => {
    setMissionNotification(msg);
    setTimeout(() => {
      setMissionNotification(null);
    }, 4500);
  }, []);

  const handleStartPlay = () => {
    setGameMode('PLAYING');
    stateRef.current.mode = 'PLAYING';
    soundEngine.playCinematicChime();
  };

  const handleToggleMute = () => {
    const next = !isAudioMuted;
    setIsAudioMuted(next);
    soundEngine.setMuted(next);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Three.js Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e111a);
    scene.fog = new THREE.FogExp2(0x191e2b, 0.0055);
    stateRef.current.scene = scene;

    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      600
    );
    stateRef.current.camera = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    stateRef.current.renderer = renderer;

    container.appendChild(renderer.domElement);

    // 2. Cinematic Lighting
    // Directional Sunlight (Warm golden hour)
    const sunLight = new THREE.DirectionalLight(0xfff1cf, 2.8);
    sunLight.position.set(65, 85, 45);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 280;
    const shadowD = 90;
    sunLight.shadow.camera.left = -shadowD;
    sunLight.shadow.camera.right = shadowD;
    sunLight.shadow.camera.top = shadowD;
    sunLight.shadow.camera.bottom = -shadowD;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Sky & Bounce Ambient
    const hemiLight = new THREE.HemisphereLight(0x7685a5, 0x3d352b, 1.2);
    scene.add(hemiLight);

    // Rim lighting for character cinematic reveal
    const rimLight = new THREE.DirectionalLight(0x9d72ff, 1.8);
    rimLight.position.set(-25, 12, -20);
    scene.add(rimLight);

    // 3. Volumetric Floating Dust Particles (Cinematic sunlight effect)
    const particleCount = 750;
    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 160;
      dustPositions[i * 3 + 1] = Math.random() * 25 + 0.5;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffe8a3,
      size: 0.35,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const dustParticles = new THREE.Points(dustGeo, dustMat);
    scene.add(dustParticles);
    stateRef.current.dustParticles = dustParticles;

    // 4. Build College Campus Environment
    const { collisionBoxes, fountainWater } = buildCollegeCampus(scene);
    stateRef.current.collisionBoxes = collisionBoxes;
    stateRef.current.fountainWater = fountainWater;

    // 5. Build Custom 3D Friend Character
    const character = build3DCharacter(true);
    character.root.position.copy(stateRef.current.playerPos);
    scene.add(character.root);
    stateRef.current.character = character;

    // 6. Build Interactive Vehicles
    const vehicles = buildVehicles(scene);
    stateRef.current.vehicles = vehicles;

    // 7. Build NPCs and Missions
    const { npcs, initialMissions } = buildNPCs(scene);
    stateRef.current.npcs = npcs;
    setActiveMissions(initialMissions);
    setActiveMission(initialMissions[0]);

    // 8. Event Listeners for Keyboard & Mouse Controls
    const onKeyDown = (e: KeyboardEvent) => {
      const keys = stateRef.current.keys;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keys.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keys.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keys.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keys.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          keys.sprint = true;
          break;
        case 'Space':
          if (stateRef.current.mode === 'IN_VEHICLE') {
            keys.handbrake = true;
          } else if (stateRef.current.isGrounded && !stateRef.current.isJumping) {
            stateRef.current.isJumping = true;
            stateRef.current.jumpTimer = 0;
            soundEngine.playJump();
          }
          break;
        case 'KeyE':
          handleInteractPress();
          break;
        case 'KeyH':
          setShowHelp((prev) => !prev);
          break;
        case 'Escape':
          if (stateRef.current.mode === 'IN_VEHICLE') {
            exitVehicle();
          } else if (stateRef.current.mode === 'TALKING_NPC') {
            closeDialogue();
          }
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const keys = stateRef.current.keys;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keys.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keys.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keys.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          keys.sprint = false;
          break;
        case 'Space':
          keys.handbrake = false;
          break;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.target !== renderer.domElement) return;
      stateRef.current.isMouseDown = true;
      stateRef.current.lastMouseX = e.clientX;
      stateRef.current.lastMouseY = e.clientY;
    };

    const onMouseUp = () => {
      stateRef.current.isMouseDown = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!stateRef.current.isMouseDown) return;
      const dx = e.clientX - stateRef.current.lastMouseX;
      const dy = e.clientY - stateRef.current.lastMouseY;
      stateRef.current.lastMouseX = e.clientX;
      stateRef.current.lastMouseY = e.clientY;

      stateRef.current.cameraYaw -= dx * 0.004;
      stateRef.current.cameraPitch = Math.max(
        -0.2,
        Math.min(1.1, stateRef.current.cameraPitch + dy * 0.004)
      );
    };

    const onWheel = (e: WheelEvent) => {
      stateRef.current.cameraDistance = Math.max(
        3.5,
        Math.min(14, stateRef.current.cameraDistance + e.deltaY * 0.005)
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    container.addEventListener('wheel', onWheel, { passive: true });

    // Handle Window Resize
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // 9. Main Render and Animation Loop
    let lastTime = performance.now();
    let stepCount = 0;
    let animFrameId = 0;

    const gameLoop = (now: number) => {
      animFrameId = requestAnimationFrame(gameLoop);
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;
      const time = now / 1000;

      const state = stateRef.current;

      // Animate fountain water
      if (state.fountainWater) {
        state.fountainWater.rotation.y = time * 0.4;
      }

      // Animate dust particles drifting
      if (state.dustParticles) {
        const positions = state.dustParticles.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          positions[i * 3 + 1] -= dt * 0.8;
          positions[i * 3] += Math.sin(time + i) * dt * 0.3;
          if (positions[i * 3 + 1] < 0.2) {
            positions[i * 3 + 1] = 22;
          }
        }
        state.dustParticles.geometry.attributes.position.needsUpdate = true;
      }

      // Update NPCs
      state.npcs.forEach((npc) => {
        npc.update(time);
        if (state.mode === 'PLAYING') {
          const distToPlayer = npc.group.position.distanceTo(state.playerPos);
          if (distToPlayer < 12) {
            npc.lookAt(state.playerPos);
          }
        }
      });

      // MODE 1 & 2: CINEMATIC OPENING SEQUENCE
      if (state.mode === 'INTRO_FADE' || state.mode === 'CINEMATIC_APPROACH' || state.mode === 'TITLE_REVEAL') {
        state.introElapsed += dt;

        if (state.introElapsed < 1.0) {
          setIntroStep(1);
          // Black screen approach: high above campus
          camera.position.set(0, 70, 110);
          camera.lookAt(0, 10, 0);
        } else if (state.introElapsed < 5.2) {
          setIntroStep(2);
          if (state.mode !== 'CINEMATIC_APPROACH') {
            state.mode = 'CINEMATIC_APPROACH';
            setGameMode('CINEMATIC_APPROACH');
          }
          // Camera swoops smoothly down towards the central quad and custom friend character
          const t = (state.introElapsed - 1.0) / 4.2;
          const easeT = 1 - Math.pow(1 - t, 3);

          const camX = Math.cos(easeT * Math.PI * 0.7) * (60 - easeT * 48);
          const camY = 55 - easeT * 48;
          const camZ = 90 - easeT * 76;

          camera.position.set(camX, camY, camZ);
          camera.lookAt(0, 2.2, 8);

          // Animate character standing in sunlight
          state.character?.animate(time, false, false, false, 0);
        } else {
          setIntroStep(3);
          if (state.mode !== 'TITLE_REVEAL') {
            state.mode = 'TITLE_REVEAL';
            setGameMode('TITLE_REVEAL');
            soundEngine.playCinematicChime();
          }
          // Camera slowly orbits character full body with rim lighting
          const orbitAngle = (state.introElapsed - 5.2) * 0.45;
          const camX = Math.sin(orbitAngle) * 5.2;
          const camZ = 8 + Math.cos(orbitAngle) * 5.2;
          camera.position.set(camX, 2.2 + Math.sin(orbitAngle * 0.5) * 0.4, camZ);
          camera.lookAt(0, 1.8, 8);

          state.character?.animate(time, false, false, false, 0);
        }

        renderer.render(scene, camera);
        return;
      }

      // MODE 3: DRIVING VEHICLE
      if (state.mode === 'IN_VEHICLE' && state.currentVehicle) {
        const v = state.currentVehicle;
        const fwd = (state.keys.forward ? 1 : 0) - (state.keys.backward ? 1 : 0);
        const trn = (state.keys.left ? 1 : 0) - (state.keys.right ? 1 : 0);
        v.update(dt, fwd, trn, state.keys.handbrake);

        setVehicleSpeed(Math.round(Math.abs(v.data.speed) * 3.6));
        soundEngine.updateEngineSound(v.data.speed, true);

        // Keep player position anchored to car
        state.playerPos.set(v.group.position.x, v.group.position.y + 0.8, v.group.position.z);
        if (state.character) {
          state.character.root.position.copy(state.playerPos);
          state.character.root.visible = false; // Player is inside car
        }

        // Camera smoothly follows vehicle behind
        const carRot = v.group.rotation.y;
        const targetCamYaw = carRot + Math.PI;
        state.cameraYaw += (targetCamYaw - state.cameraYaw) * Math.min(1, dt * 4.5);

        const camDist = 9.5;
        const camHeight = 3.6;
        const camX = v.group.position.x + Math.sin(state.cameraYaw) * camDist;
        const camZ = v.group.position.z + Math.cos(state.cameraYaw) * camDist;
        const camY = v.group.position.y + camHeight + Math.sin(state.cameraPitch) * 2;

        camera.position.set(camX, camY, camZ);
        camera.lookAt(v.group.position.x, v.group.position.y + 1.2, v.group.position.z);

        // Check mission progress when in vehicle
        checkMissionProximity(v.group.position);

        renderer.render(scene, camera);
        return;
      }

      // MODE 4: THIRD-PERSON GTA-STYLE ON-FOOT GAMEPLAY
      if (state.mode === 'PLAYING' || state.mode === 'TALKING_NPC') {
        const moveX = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0) + state.touchMove.x;
        const moveZ = (state.keys.backward ? 1 : 0) - (state.keys.forward ? 1 : 0) + state.touchMove.y;

        const isMoving = Math.hypot(moveX, moveZ) > 0.1 && state.mode !== 'TALKING_NPC';
        const isSprinting = isMoving && state.keys.sprint;
        const baseSpeed = isSprinting ? 12.0 : 5.8;

        // Jump physics
        let jumpProgress = 0;
        if (state.isJumping) {
          state.jumpTimer += dt * 2.2;
          jumpProgress = Math.min(1, state.jumpTimer);
          if (state.jumpTimer >= 1.0) {
            state.isJumping = false;
            state.jumpTimer = 0;
          }
        }

        if (isMoving) {
          // Camera-relative movement
          const inputAngle = Math.atan2(moveX, moveZ);
          const moveAngle = state.cameraYaw + inputAngle;

          state.playerRotY = moveAngle + Math.PI;

          const speed = baseSpeed * dt;
          const nextX = state.playerPos.x + Math.sin(moveAngle) * speed;
          const nextZ = state.playerPos.z + Math.cos(moveAngle) * speed;

          // Collision detection against campus buildings & props
          let collides = false;
          for (const box of state.collisionBoxes) {
            if (
              nextX > box.minX &&
              nextX < box.maxX &&
              nextZ > box.minZ &&
              nextZ < box.maxZ
            ) {
              collides = true;
              break;
            }
          }

          if (!collides) {
            state.playerPos.x = Math.max(-175, Math.min(175, nextX));
            state.playerPos.z = Math.max(-175, Math.min(175, nextZ));
          }

          // Footstep audio synthesizer
          stepCount += dt * (isSprinting ? 9.5 : 5.5);
          if (stepCount >= 1.0) {
            stepCount = 0;
            soundEngine.playFootstep(isSprinting);
          }
        }

        // Update character mesh & animation
        if (state.character) {
          state.character.root.visible = true;
          state.character.root.position.copy(state.playerPos);
          state.character.root.rotation.y = state.playerRotY;
          state.character.animate(time, isMoving, isSprinting, state.isJumping, jumpProgress);
        }

        // GTA-style third-person camera positioning
        const camDist = state.cameraDistance;
        const camTarget = new THREE.Vector3(
          state.playerPos.x,
          state.playerPos.y + 1.8,
          state.playerPos.z
        );

        const camX = camTarget.x + Math.sin(state.cameraYaw) * Math.cos(state.cameraPitch) * camDist;
        const camZ = camTarget.z + Math.cos(state.cameraYaw) * Math.cos(state.cameraPitch) * camDist;
        const camY = camTarget.y + Math.sin(state.cameraPitch) * camDist + 0.4;

        camera.position.set(camX, camY, camZ);
        camera.lookAt(camTarget.x, camTarget.y + 0.2, camTarget.z);

        // Check interaction proximity with Vehicles & NPCs
        checkProximity();

        // Check Mission Objectives
        checkMissionProximity(state.playerPos);
      }

      renderer.render(scene, camera);
    };

    animFrameId = requestAnimationFrame(gameLoop);

    // Helpers
    function checkProximity() {
      const state = stateRef.current;
      let foundPrompt: string | null = null;
      state.currentVehicle = null;
      state.activeNPC = null;

      // Check nearest vehicle
      for (const v of state.vehicles) {
        const d = state.playerPos.distanceTo(v.group.position);
        if (d < 5.0) {
          state.currentVehicle = v;
          foundPrompt = `Press [E] to drive ${v.data.name}`;
          break;
        }
      }

      // Check nearest NPC
      if (!foundPrompt) {
        for (const npc of state.npcs) {
          const d = state.playerPos.distanceTo(npc.group.position);
          if (d < 4.2) {
            state.activeNPC = npc;
            foundPrompt = `Press [E] to talk to ${npc.data.name}`;
            break;
          }
        }
      }

      setPromptText(foundPrompt);
    }

    function checkMissionProximity(pos: THREE.Vector3) {
      if (!activeMission || activeMission.completed) return;
      const target = new THREE.Vector3(...activeMission.targetPos);
      const dist = pos.distanceTo(target);

      if (dist <= activeMission.targetRadius) {
        activeMission.completed = true;
        soundEngine.playInteract();
        notifyMission(`Mission Completed: ${activeMission.title}! ${activeMission.rewardText}`);

        // Progress to next mission
        setActiveMissions((prev) =>
          prev.map((m) => (m.id === activeMission.id ? { ...m, completed: true } : m))
        );

        const nextMission = activeMissions.find((m) => !m.completed && m.id !== activeMission.id);
        if (nextMission) {
          setTimeout(() => {
            setActiveMission(nextMission);
            notifyMission(`New Mission Available: ${nextMission.title} (${nextMission.giver})`);
          }, 3500);
        }
      }
    }

    function handleInteractPress() {
      const state = stateRef.current;
      if (state.mode === 'IN_VEHICLE') {
        exitVehicle();
        return;
      }

      if (state.currentVehicle) {
        // Enter vehicle
        state.mode = 'IN_VEHICLE';
        setGameMode('IN_VEHICLE');
        soundEngine.playInteract();
        notifyMission(`Entered ${state.currentVehicle.data.name}. Drive with WASD!`);
        return;
      }

      if (state.activeNPC) {
        // Talk to NPC
        const npc = state.activeNPC.data;
        state.mode = 'TALKING_NPC';
        setGameMode('TALKING_NPC');
        soundEngine.playInteract();
        setCurrentDialogue({
          npc,
          text: npc.dialogue[0],
          index: 0,
        });
      }
    }

    function exitVehicle() {
      const state = stateRef.current;
      if (state.currentVehicle) {
        soundEngine.stopEngine();
        state.playerPos.set(
          state.currentVehicle.group.position.x + 2.5,
          0,
          state.currentVehicle.group.position.z
        );
        state.currentVehicle = null;
        state.mode = 'PLAYING';
        setGameMode('PLAYING');
        setVehicleSpeed(0);
        soundEngine.playInteract();
      }
    }

    function closeDialogue() {
      const state = stateRef.current;
      state.mode = 'PLAYING';
      setGameMode('PLAYING');
      setCurrentDialogue(null);
    }

    // Cleanup
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('wheel', onWheel);
      soundEngine.stopEngine();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [activeMission, activeMissions, notifyMission]);

  const advanceDialogue = () => {
    if (!currentDialogue) return;
    const { npc, index } = currentDialogue;
    if (index + 1 < npc.dialogue.length) {
      setCurrentDialogue({
        npc,
        text: npc.dialogue[index + 1],
        index: index + 1,
      });
      soundEngine.playInteract();
    } else {
      // Finished dialogue
      setCurrentDialogue(null);
      setGameMode('PLAYING');
      stateRef.current.mode = 'PLAYING';

      if (npc.missionId) {
        const found = activeMissions.find((m) => m.id === npc.missionId);
        if (found) {
          setActiveMission(found);
          notifyMission(`Mission Active: ${found.title}! ${found.description}`);
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black text-white select-none">
      {/* 3D WebGL Canvas Viewport */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Bar HUD */}
      <header className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-10 pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/20 text-xs font-medium text-white transition-all hover:scale-105"
            title="Return to Zenith Overview"
          >
            <span>← Exit to Zenith</span>
          </button>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0918]/70 backdrop-blur-md border border-[#c9b2ff]/30 text-xs text-[#c9b2ff]">
            <span className="w-2 h-2 rounded-full bg-[#10b981] animate-ping"></span>
            <span>FRIENDVERSE 3D OPEN-WORLD</span>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setShowHelp((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 border border-white/10 text-xs font-medium"
            title="Controls & Shortcuts"
          >
            [H] Controls
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            className="px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 border border-white/10 text-xs font-medium"
          >
            {isAudioMuted ? '🔇 Audio Muted' : '🔊 Audio On'}
          </button>
        </div>
      </header>

      {/* OPENING CINEMATIC SEQUENCE OVERLAY */}
      {gameMode === 'INTRO_FADE' || gameMode === 'CINEMATIC_APPROACH' || gameMode === 'TITLE_REVEAL' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-between pointer-events-none p-8 z-20">
          {/* Black fade-in transition */}
          <div
            className={`absolute inset-0 bg-black transition-opacity duration-1000 ${
              introStep >= 2 ? 'opacity-0' : 'opacity-100'
            }`}
          />

          <div className="relative text-center mt-12 transition-all duration-700">
            {introStep >= 2 && (
              <span className="inline-block text-xs uppercase tracking-[0.3em] text-[#c9b2ff] bg-black/50 px-4 py-1 rounded-full border border-[#c9b2ff]/30 backdrop-blur-md">
                College Campus Simulation
              </span>
            )}
          </div>

          {/* Cinematic Title & Play Card */}
          <div
            className={`relative flex flex-col items-center text-center max-w-xl transition-all duration-1000 transform ${
              gameMode === 'TITLE_REVEAL'
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-8 scale-95'
            }`}
          >
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-white via-[#c9b2ff] to-[#8e56ff] bg-clip-text text-transparent drop-shadow-[0_10px_20px_rgba(142,86,255,0.4)]">
              FRIENDVERSE
            </h1>
            <p className="mt-3 text-sm md:text-base text-white/80 max-w-md font-light">
              Explore the campus freely. Drive hypersonic vehicles, unlock orbital data nodes, and hang out with friends.
            </p>

            <button
              type="button"
              onClick={handleStartPlay}
              className="mt-6 pointer-events-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-[#8e56ff] to-[#c9b2ff] text-[#0D0A16] font-bold text-lg tracking-wide hover:shadow-[0_0_30px_rgba(201,178,255,0.8)] transition-all hover:scale-105 active:scale-95 cursor-pointer animate-pulse"
            >
              PLAY NOW ▶
            </button>
            <span className="mt-2 text-[11px] text-white/50">WASD to move · Mouse to look · Space to jump · Shift to sprint</span>
          </div>

          <div className="relative text-xs text-white/40 tracking-wider">
            POWERED BY THREE.JS & REAL-TIME WEBGL RENDERING
          </div>
        </div>
      ) : null}

      {/* GAMEPLAY HUD: Missions, Mini-Map, Proximity Prompt */}
      {gameMode === 'PLAYING' || gameMode === 'IN_VEHICLE' || gameMode === 'TALKING_NPC' ? (
        <>
          {/* Active Mission Card in Top-Left */}
          {activeMission && (
            <div className="absolute top-16 left-4 max-w-xs p-3.5 rounded-xl bg-[#0B0918]/80 backdrop-blur-md border border-white/15 text-xs z-10">
              <div className="flex items-center justify-between text-white/50 text-[10px] uppercase font-semibold">
                <span>Mission Directive</span>
                <span>{activeMission.completed ? 'COMPLETED' : 'ACTIVE'}</span>
              </div>
              <div className="text-sm font-bold text-[#c9b2ff] mt-1">
                {activeMission.title}
              </div>
              <p className="text-white/70 mt-1 leading-relaxed">
                {activeMission.description}
              </p>
              <div className="mt-2 text-[10px] text-white/40 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A6FB89]"></span>
                <span>Contact: {activeMission.giver}</span>
              </div>
            </div>
          )}

          {/* Interaction Proximity Prompt in Center */}
          {promptText && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full bg-black/85 backdrop-blur-md border border-[#c9b2ff]/50 text-sm font-medium text-white shadow-[0_4px_24px_rgba(0,0,0,0.5)] z-20 flex items-center gap-2 animate-bounce">
              <span className="w-2 h-2 rounded-full bg-[#c9b2ff]"></span>
              <span>{promptText}</span>
            </div>
          )}

          {/* Vehicle Dashboard Speedometer */}
          {gameMode === 'IN_VEHICLE' && (
            <div className="absolute bottom-6 right-6 p-4 rounded-2xl bg-black/75 backdrop-blur-lg border border-white/20 flex flex-col items-center min-w-[120px] z-10">
              <span className="text-[10px] uppercase tracking-wider text-white/50">Speed</span>
              <div className="text-4xl font-extrabold text-[#c9b2ff] tracking-tight">
                {vehicleSpeed}
              </div>
              <span className="text-[10px] text-white/50">KM/H</span>
              <div className="mt-2 text-[10px] text-white/70 bg-white/10 px-2 py-0.5 rounded">
                [Space] Handbrake · [E] Exit
              </div>
            </div>
          )}

          {/* Mini-Map Radar in Bottom-Left */}
          <div className="absolute bottom-6 left-6 w-36 h-36 rounded-2xl bg-[#0B0918]/85 backdrop-blur-md border border-white/20 p-2 overflow-hidden shadow-2xl z-10 hidden sm:block">
            <div className="relative w-full h-full rounded-xl bg-[#141622] overflow-hidden flex items-center justify-center border border-white/5">
              {/* Radar Grid Lines */}
              <div className="absolute inset-0 border border-white/10 rounded-full scale-75" />
              <div className="absolute inset-0 border border-white/10 rounded-full scale-50" />
              <div className="absolute w-full h-px bg-white/10" />
              <div className="absolute h-full w-px bg-white/10" />

              {/* Player Arrow at center */}
              <div className="w-3 h-3 border-l-2 border-b-2 border-[#10b981] rotate-45 transform" />

              {/* Mission Beacon Indicator */}
              <div className="absolute top-4 right-6 w-2 h-2 rounded-full bg-[#c9b2ff] animate-ping" />
              <div className="absolute bottom-3 left-3 text-[9px] text-white/40">RADAR 150m</div>
            </div>
          </div>

          {/* Mobile Touch Controls for Phone Viewports (<= 900px) */}
          <div className="sm:hidden absolute bottom-6 left-4 right-4 flex items-center justify-between pointer-events-none z-20">
            {/* D-Pad Buttons */}
            <div className="grid grid-cols-3 gap-1 pointer-events-auto">
              <div></div>
              <button
                type="button"
                className="w-12 h-12 rounded-xl bg-black/60 border border-white/20 text-lg flex items-center justify-center active:bg-white/30"
                onTouchStart={() => (stateRef.current.keys.forward = true)}
                onTouchEnd={() => (stateRef.current.keys.forward = false)}
              >
                ▲
              </button>
              <div></div>
              <button
                type="button"
                className="w-12 h-12 rounded-xl bg-black/60 border border-white/20 text-lg flex items-center justify-center active:bg-white/30"
                onTouchStart={() => (stateRef.current.keys.left = true)}
                onTouchEnd={() => (stateRef.current.keys.left = false)}
              >
                ◀
              </button>
              <button
                type="button"
                className="w-12 h-12 rounded-xl bg-black/60 border border-white/20 text-lg flex items-center justify-center active:bg-white/30"
                onTouchStart={() => (stateRef.current.keys.backward = true)}
                onTouchEnd={() => (stateRef.current.keys.backward = false)}
              >
                ▼
              </button>
              <button
                type="button"
                className="w-12 h-12 rounded-xl bg-black/60 border border-white/20 text-lg flex items-center justify-center active:bg-white/30"
                onTouchStart={() => (stateRef.current.keys.right = true)}
                onTouchEnd={() => (stateRef.current.keys.right = false)}
              >
                ▶
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pointer-events-auto">
              <button
                type="button"
                className="w-14 h-14 rounded-full bg-[#8e56ff]/80 border border-[#c9b2ff] text-xs font-bold flex items-center justify-center active:bg-white active:text-black"
                onTouchStart={() => {
                  if (stateRef.current.isGrounded && !stateRef.current.isJumping) {
                    stateRef.current.isJumping = true;
                    stateRef.current.jumpTimer = 0;
                    soundEngine.playJump();
                  }
                }}
              >
                JUMP
              </button>
              <button
                type="button"
                className="w-14 h-14 rounded-full bg-[#059669]/80 border border-[#34d399] text-xs font-bold flex items-center justify-center active:bg-white active:text-black"
                onTouchStart={() => {
                  const state = stateRef.current;
                  if (state.currentVehicle) {
                    state.mode = 'IN_VEHICLE';
                    setGameMode('IN_VEHICLE');
                  } else if (state.activeNPC) {
                    state.mode = 'TALKING_NPC';
                    setGameMode('TALKING_NPC');
                    setCurrentDialogue({
                      npc: state.activeNPC.data,
                      text: state.activeNPC.data.dialogue[0],
                      index: 0,
                    });
                  }
                }}
              >
                [E]
              </button>
            </div>
          </div>
        </>
      ) : null}

      {/* NPC Dialogue Box */}
      {currentDialogue && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-11/12 max-w-xl p-6 rounded-2xl bg-[#0D0A16]/95 backdrop-blur-xl border border-[#c9b2ff]/40 shadow-2xl z-30 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm"
              style={{ backgroundColor: currentDialogue.npc.color }}
            >
              {currentDialogue.npc.name[0]}
            </div>
            <div>
              <div className="text-base font-bold text-white">{currentDialogue.npc.name}</div>
              <div className="text-xs text-[#c9b2ff]">{currentDialogue.npc.role}</div>
            </div>
          </div>
          <p className="mt-4 text-sm text-white/90 leading-relaxed font-normal">
            &ldquo;{currentDialogue.text}&rdquo;
          </p>
          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={advanceDialogue}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#8e56ff] to-[#c9b2ff] text-[#0D0A16] font-semibold text-xs hover:opacity-90 transition-opacity cursor-pointer"
            >
              {currentDialogue.index + 1 < currentDialogue.npc.dialogue.length
                ? 'Continue ▶'
                : 'Accept & Close ✔'}
            </button>
          </div>
        </div>
      )}

      {/* Mission Toast Notification Banner */}
      {missionNotification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl bg-[#8e56ff]/90 backdrop-blur-md border border-white/30 text-white font-medium text-xs md:text-sm shadow-2xl z-40 flex items-center gap-3 animate-bounce">
          <span className="text-lg">⭐</span>
          <span>{missionNotification}</span>
        </div>
      )}

      {/* Controls Help Modal */}
      {showHelp && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-40">
          <div className="max-w-md w-full p-6 rounded-2xl bg-[#0D0A16] border border-white/20 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#c9b2ff]">Controls & Gameplay</h2>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="text-white/50 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs text-white/80">
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">W, A, S, D / Arrows</span>
                <span>Move character / Steer car</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">Left Mouse Drag</span>
                <span>Orbit 3rd-person camera</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">Spacebar</span>
                <span>Jump / Handbrake in vehicle</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">Left Shift</span>
                <span>Sprint faster</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">E Key</span>
                <span>Interact with NPCs & Vehicles</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">Mouse Scroll Wheel</span>
                <span>Camera Zoom in / out</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="font-semibold text-white">Escape</span>
                <span>Exit vehicle / Close dialogue</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="mt-6 w-full py-2.5 rounded-xl bg-[#c9b2ff] text-[#0B0918] font-bold text-xs"
            >
              Close Guide
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
