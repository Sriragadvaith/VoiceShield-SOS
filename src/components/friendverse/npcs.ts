import * as THREE from 'three';
import type { NPCData, Mission } from './types';

export interface InteractiveNPC {
  data: NPCData;
  group: THREE.Group;
  lookAt: (target: THREE.Vector3) => void;
  update: (time: number) => void;
}

export function buildNPCs(scene: THREE.Scene): {
  npcs: InteractiveNPC[];
  initialMissions: Mission[];
} {
  const npcs: InteractiveNPC[] = [];

  const initialMissions: Mission[] = [
    {
      id: 'mission_telemetry',
      title: 'Orbital Telemetry Link',
      giver: 'Prof. Davis',
      description: 'Visit the Science Complex rooftop dome to align the high-gain telemetry sensor with Zenith-V4.',
      targetPos: [0, 0, 96],
      targetRadius: 10,
      completed: false,
      rewardText: 'Orbital telemetry uplink locked! Feed latency: 0.08ms.',
    },
    {
      id: 'mission_data_node',
      title: 'Global Node Alpha Uplink',
      giver: 'Maya R.',
      description: 'Head to the Library Clock Tower at the west campus wing to deploy Global Node Alpha.',
      targetPos: [-124, 0, 0],
      targetRadius: 12,
      completed: false,
      rewardText: 'Node Alpha active! Data throughput at 99.98% escape velocity.',
    },
    {
      id: 'mission_speed_run',
      title: 'Campus Speed Sprint',
      giver: 'Jordan',
      description: 'Hop into the Zenith Hyper-GT or sprint across the southern avenue to reach the Student Pavilion.',
      targetPos: [124, 0, 0],
      targetRadius: 14,
      completed: false,
      rewardText: 'Circuit completed in record time! Campus map fully synchronized.',
    },
  ];

  const createNPC = (
    id: string,
    name: string,
    role: string,
    pos: [number, number, number],
    rotY: number,
    colorHex: number,
    dialogue: string[],
    missionId?: string
  ): InteractiveNPC => {
    const group = new THREE.Group();
    group.position.set(...pos);
    group.rotation.y = rotY;

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xdfab8e,
      roughness: 0.7,
    });
    const outfitMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.8,
    });

    // Body
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), outfitMat);
    torso.position.y = 1.9;
    torso.castShadow = true;
    group.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.48), skinMat);
    head.position.y = 2.75;
    head.castShadow = true;
    group.add(head);

    // Hair
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.52), darkMat);
    hair.position.y = 3.02;
    group.add(hair);

    // Legs
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.3, 0.32), darkMat);
    leftLeg.position.set(-0.25, 0.7, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.3, 0.32), darkMat);
    rightLeg.position.set(0.25, 0.7, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Floating Interaction Beacon Ring
    const ringGeo = new THREE.RingGeometry(0.9, 1.1, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xc9b2ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });
    const beacon = new THREE.Mesh(ringGeo, ringMat);
    beacon.rotation.x = Math.PI / 2;
    beacon.position.y = 0.05;
    group.add(beacon);

    scene.add(group);

    const data: NPCData = {
      id,
      name,
      role,
      position: pos,
      rotation: rotY,
      dialogue,
      missionId,
      color: '#' + colorHex.toString(16),
    };

    const lookAt = (target: THREE.Vector3) => {
      const angle = Math.atan2(target.x - group.position.x, target.z - group.position.z);
      group.rotation.y = angle;
    };

    const update = (time: number) => {
      // Gentle idle breathing
      torso.position.y = 1.9 + Math.sin(time * 2.5) * 0.02;
      head.position.y = 2.75 + Math.sin(time * 2.5) * 0.02;
      beacon.rotation.z += 0.02;
      const pulse = 0.5 + Math.sin(time * 4) * 0.3;
      ringMat.opacity = pulse;
    };

    return { data, group, lookAt, update };
  };

  // 1. Professor Davis
  npcs.push(
    createNPC(
      'npc_davis',
      'Prof. Davis',
      'Chair of Orbital Computing',
      [6, 0, 78],
      Math.PI,
      0x059669,
      [
        "Welcome to Friendverse Campus! We are syncing our deep-space telemetry pipeline with the Zenith orbital cloud.",
        "Our telemetry array on top of the Science Complex needs calibration with Zenith-V4. Can you head over and secure the uplink?",
      ],
      'mission_telemetry'
    )
  );

  // 2. Maya R. (from Zenith Systems)
  npcs.push(
    createNPC(
      'npc_maya',
      'Maya R.',
      'Zenith Mission Commander',
      [-8, 0, 10],
      -Math.PI / 4,
      0x7c3aed,
      [
        "Hey! Great to see you in the Friendverse simulation. The real-time data stream is flowing past the horizon.",
        "We need Global Node Alpha online at the Library Clock Tower. Deploying it will bring our target ARR to $50M and push telemetry escape velocity to 99.98%!",
      ],
      'mission_data_node'
    )
  );

  // 3. Jordan
  npcs.push(
    createNPC(
      'npc_jordan',
      'Jordan',
      'Campus Guide & Racer',
      [22, 0, -20],
      -Math.PI / 2,
      0xe11d48,
      [
        "Hey friend! Need a quick tour of the campus grounds? You can run with Shift, jump with Space, or hop into the Zenith Hyper-GT on the south road!",
        "Take on the quad circuit speed challenge by heading to the East Student Pavilion. Let's see how fast you can clear it!",
      ],
      'mission_speed_run'
    )
  );

  return { npcs, initialMissions };
}
