import * as THREE from 'three';
import type { VehicleData } from './types';

export interface InteractiveVehicle {
  data: VehicleData;
  group: THREE.Group;
  frontLeftWheel: THREE.Group;
  frontRightWheel: THREE.Group;
  rearLeftWheel: THREE.Group;
  rearRightWheel: THREE.Group;
  headlightL: THREE.SpotLight;
  headlightR: THREE.SpotLight;
  update: (
    dt: number,
    forward: number,
    turn: number,
    handbrake: boolean
  ) => void;
}

export function buildVehicles(scene: THREE.Scene): InteractiveVehicle[] {
  const vehicles: InteractiveVehicle[] = [];

  const carGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.85,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.9,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.2,
  });

  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const createCar = (
    id: string,
    name: string,
    initX: number,
    initZ: number,
    initRot: number,
    colorHex: number
  ): InteractiveVehicle => {
    const group = new THREE.Group();
    group.position.set(initX, 0, initZ);
    group.rotation.y = initRot;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.25,
      metalness: 0.75,
    });

    // Lower chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 5.2), bodyMat);
    chassis.position.y = 0.65;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Cabin / Roof
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 2.8), bodyMat);
    cabin.position.set(0, 1.25, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    // Windshield & Windows
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 2.7), carGlassMat);
    windshield.position.set(0, 1.26, -0.2);
    group.add(windshield);

    // Front Bumper / Hood slope
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 1.4), bodyMat);
    hood.position.set(0, 0.85, 1.6);
    hood.rotation.x = 0.1;
    hood.castShadow = true;
    group.add(hood);

    // Rear Spoiler
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.4), bodyMat);
    spoilerWing.position.set(0, 1.5, -2.4);
    group.add(spoilerWing);

    const spoilerStand1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.2), bodyMat);
    spoilerStand1.position.set(-0.9, 1.25, -2.4);
    group.add(spoilerStand1);

    const spoilerStand2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.2), bodyMat);
    spoilerStand2.position.set(0.9, 1.25, -2.4);
    group.add(spoilerStand2);

    // Headlights
    const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.1), lightMat);
    hl1.position.set(-0.8, 0.65, 2.61);
    group.add(hl1);

    const hl2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.1), lightMat);
    hl2.position.set(0.8, 0.65, 2.61);
    group.add(hl2);

    // Taillights
    const tl1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.1), tailLightMat);
    tl1.position.set(-0.8, 0.7, -2.61);
    group.add(tl1);

    const tl2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.1), tailLightMat);
    tl2.position.set(0.8, 0.7, -2.61);
    group.add(tl2);

    // Spotlights for headlights
    const headlightL = new THREE.SpotLight(0xfffaed, 2.5, 35, Math.PI / 6, 0.4, 1);
    headlightL.position.set(-0.8, 0.7, 2.6);
    const targetL = new THREE.Object3D();
    targetL.position.set(-0.8, 0.2, 18);
    group.add(targetL);
    headlightL.target = targetL;
    group.add(headlightL);

    const headlightR = new THREE.SpotLight(0xfffaed, 2.5, 35, Math.PI / 6, 0.4, 1);
    headlightR.position.set(0.8, 0.7, 2.6);
    const targetR = new THREE.Object3D();
    targetR.position.set(0.8, 0.2, 18);
    group.add(targetR);
    headlightR.target = targetR;
    group.add(headlightR);

    // Wheels builder
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 18);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.36, 12);
    rimGeo.rotateZ(Math.PI / 2);

    const makeWheel = (x: number, z: number) => {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(x, 0.42, z);

      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.castShadow = true;
      wheelPivot.add(tire);

      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheelPivot.add(rim);

      group.add(wheelPivot);
      return wheelPivot;
    };

    const frontLeftWheel = makeWheel(-1.25, 1.6);
    const frontRightWheel = makeWheel(1.25, 1.6);
    const rearLeftWheel = makeWheel(-1.25, -1.6);
    const rearRightWheel = makeWheel(1.25, -1.6);

    scene.add(group);

    const data: VehicleData = {
      id,
      name,
      position: [initX, 0, initZ],
      rotation: initRot,
      speed: 0,
      maxSpeed: 28,
      acceleration: 18,
      turnSpeed: 2.2,
      color: '#' + colorHex.toString(16),
    };

    let currentSteer = 0;

    const update = (
      dt: number,
      forward: number,
      turn: number,
      handbrake: boolean
    ) => {
      // Acceleration & deceleration
      if (forward !== 0) {
        data.speed += forward * data.acceleration * dt;
        data.speed = Math.max(-data.maxSpeed * 0.4, Math.min(data.maxSpeed, data.speed));
      } else {
        // Coasting friction
        data.speed *= Math.pow(0.88, dt * 60);
        if (Math.abs(data.speed) < 0.05) data.speed = 0;
      }

      if (handbrake) {
        data.speed *= Math.pow(0.4, dt * 60);
      }

      // Steering
      const steerTarget = turn * 0.45;
      currentSteer += (steerTarget - currentSteer) * Math.min(1, dt * 10);
      frontLeftWheel.rotation.y = currentSteer;
      frontRightWheel.rotation.y = currentSteer;

      // Turning based on speed
      if (Math.abs(data.speed) > 0.1) {
        const turnDelta = currentSteer * data.turnSpeed * (data.speed / data.maxSpeed) * dt;
        group.rotation.y += turnDelta;
      }

      // Move car along its forward vector
      const forwardVec = new THREE.Vector3(0, 0, 1).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        group.rotation.y
      );

      group.position.addScaledVector(forwardVec, data.speed * dt);

      // Keep within bounds
      group.position.x = Math.max(-170, Math.min(170, group.position.x));
      group.position.z = Math.max(-170, Math.min(170, group.position.z));

      // Rotate wheels with movement
      const wheelSpin = (data.speed * dt) / 0.42;
      frontLeftWheel.rotation.x += wheelSpin;
      frontRightWheel.rotation.x += wheelSpin;
      rearLeftWheel.rotation.x += wheelSpin;
      rearRightWheel.rotation.x += wheelSpin;

      data.position = [group.position.x, group.position.y, group.position.z];
      data.rotation = group.rotation.y;
    };

    return {
      data,
      group,
      frontLeftWheel,
      frontRightWheel,
      rearLeftWheel,
      rearRightWheel,
      headlightL,
      headlightR,
      update,
    };
  };

  // Car 1: Cyber Violet Sports Car parked on South campus road
  vehicles.push(
    createCar('zenith_gt', 'Zenith Hyper-GT', 15, 60, Math.PI / 2, 0x8b5cf6)
  );

  // Car 2: Electric Campus Rover near the Science Complex
  vehicles.push(
    createCar('campus_rover', 'Aegis Quantum Rover', -25, 60, -Math.PI / 2, 0x06b6d4)
  );

  return vehicles;
}
