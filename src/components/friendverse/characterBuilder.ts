import * as THREE from 'three';

export interface RiggedCharacter {
  root: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftCalf: THREE.Group;
  rightCalf: THREE.Group;
  animate: (
    time: number,
    isMoving: boolean,
    isSprinting: boolean,
    isJumping: boolean,
    jumpProgress: number
  ) => void;
}

export function build3DCharacter(isFriendCustom = true): RiggedCharacter {
  const root = new THREE.Group();

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdfab8e,
    roughness: 0.65,
    metalness: 0.05,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: isFriendCustom ? 0x221712 : 0x4a3220,
    roughness: 0.8,
  });

  // Futuristic collegiate jacket with violet/zenith accents
  const jacketMat = new THREE.MeshStandardMaterial({
    color: isFriendCustom ? 0x2b2247 : 0x1f2937,
    roughness: 0.5,
    metalness: 0.2,
  });

  const jacketTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc9b2ff,
    roughness: 0.3,
    metalness: 0.5,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1a2130,
    roughness: 0.7,
  });

  const sneakerMat = new THREE.MeshStandardMaterial({
    color: 0xf5f5f7,
    roughness: 0.3,
  });

  const sneakerSoleMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.4,
  });

  // 1. Root and Pelvis
  const pelvisGeo = new THREE.BoxGeometry(0.7, 0.4, 0.45);
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.position.y = 1.6;
  pelvis.castShadow = true;
  root.add(pelvis);

  // 2. Spine and Torso
  const spine = new THREE.Group();
  spine.position.y = 0.2;
  pelvis.add(spine);

  const torsoGeo = new THREE.BoxGeometry(0.85, 0.95, 0.55);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.y = 0.5;
  torso.castShadow = true;
  spine.add(torso);

  // Jacket chest logo / stripe
  const stripeGeo = new THREE.BoxGeometry(0.86, 0.12, 0.56);
  const stripe = new THREE.Mesh(stripeGeo, jacketTrimMat);
  stripe.position.y = 0.65;
  spine.add(stripe);

  // 3. Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.25, 12), skinMat);
  neck.position.y = 1.05;
  spine.add(neck);

  const head = new THREE.Group();
  head.position.y = 1.35;
  spine.add(head);

  const faceGeo = new THREE.BoxGeometry(0.48, 0.55, 0.5);
  const face = new THREE.Mesh(faceGeo, skinMat);
  face.castShadow = true;
  head.add(face);

  // Hair
  const hairTopGeo = new THREE.BoxGeometry(0.52, 0.25, 0.54);
  const hairTop = new THREE.Mesh(hairTopGeo, hairMat);
  hairTop.position.set(0, 0.24, -0.02);
  hairTop.castShadow = true;
  head.add(hairTop);

  const hairFringeGeo = new THREE.BoxGeometry(0.5, 0.15, 0.2);
  const hairFringe = new THREE.Mesh(hairFringeGeo, hairMat);
  hairFringe.position.set(0, 0.22, 0.24);
  head.add(hairFringe);

  // Sunglasses / Cyber Shades
  const shadesGeo = new THREE.BoxGeometry(0.44, 0.12, 0.15);
  const shadesMat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    roughness: 0.1,
    metalness: 0.9,
  });
  const shades = new THREE.Mesh(shadesGeo, shadesMat);
  shades.position.set(0, 0.05, 0.25);
  head.add(shades);

  // 4. Arms
  // Left Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.55, 0.85, 0);
  spine.add(leftArm);

  const upperArmGeo = new THREE.BoxGeometry(0.24, 0.45, 0.24);
  const leftUpperArm = new THREE.Mesh(upperArmGeo, jacketMat);
  leftUpperArm.position.y = -0.22;
  leftUpperArm.castShadow = true;
  leftArm.add(leftUpperArm);

  const leftForearm = new THREE.Group();
  leftForearm.position.y = -0.45;
  leftArm.add(leftForearm);

  const leftLowerArm = new THREE.Mesh(upperArmGeo, skinMat);
  leftLowerArm.position.y = -0.2;
  leftLowerArm.castShadow = true;
  leftForearm.add(leftLowerArm);

  const handGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.y = -0.44;
  leftForearm.add(leftHand);

  // Right Arm
  const rightArm = new THREE.Group();
  rightArm.position.set(0.55, 0.85, 0);
  spine.add(rightArm);

  const rightUpperArm = new THREE.Mesh(upperArmGeo, jacketMat);
  rightUpperArm.position.y = -0.22;
  rightUpperArm.castShadow = true;
  rightArm.add(rightUpperArm);

  const rightForearm = new THREE.Group();
  rightForearm.position.y = -0.45;
  rightArm.add(rightForearm);

  const rightLowerArm = new THREE.Mesh(upperArmGeo, skinMat);
  rightLowerArm.position.y = -0.2;
  rightLowerArm.castShadow = true;
  rightForearm.add(rightLowerArm);

  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.y = -0.44;
  rightForearm.add(rightHand);

  // 5. Legs
  const legGeo = new THREE.BoxGeometry(0.3, 0.65, 0.32);

  // Left Leg
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.25, -0.15, 0);
  pelvis.add(leftLeg);

  const leftThigh = new THREE.Mesh(legGeo, pantsMat);
  leftThigh.position.y = -0.32;
  leftThigh.castShadow = true;
  leftLeg.add(leftThigh);

  const leftCalf = new THREE.Group();
  leftCalf.position.y = -0.65;
  leftLeg.add(leftCalf);

  const leftShin = new THREE.Mesh(legGeo, pantsMat);
  leftShin.position.y = -0.32;
  leftShin.castShadow = true;
  leftCalf.add(leftShin);

  // Left Sneaker
  const sneakerGeo = new THREE.BoxGeometry(0.32, 0.2, 0.55);
  const leftShoe = new THREE.Mesh(sneakerGeo, sneakerMat);
  leftShoe.position.set(0, -0.68, 0.1);
  leftShoe.castShadow = true;
  leftCalf.add(leftShoe);

  const soleGeo = new THREE.BoxGeometry(0.34, 0.06, 0.58);
  const leftSole = new THREE.Mesh(soleGeo, sneakerSoleMat);
  leftSole.position.set(0, -0.78, 0.1);
  leftCalf.add(leftSole);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.25, -0.15, 0);
  pelvis.add(rightLeg);

  const rightThigh = new THREE.Mesh(legGeo, pantsMat);
  rightThigh.position.y = -0.32;
  rightThigh.castShadow = true;
  rightLeg.add(rightThigh);

  const rightCalf = new THREE.Group();
  rightCalf.position.y = -0.65;
  rightLeg.add(rightCalf);

  const rightShin = new THREE.Mesh(legGeo, pantsMat);
  rightShin.position.y = -0.32;
  rightShin.castShadow = true;
  rightCalf.add(rightShin);

  // Right Sneaker
  const rightShoe = new THREE.Mesh(sneakerGeo, sneakerMat);
  rightShoe.position.set(0, -0.68, 0.1);
  rightShoe.castShadow = true;
  rightCalf.add(rightShoe);

  const rightSole = new THREE.Mesh(soleGeo, sneakerSoleMat);
  rightSole.position.set(0, -0.78, 0.1);
  rightCalf.add(rightSole);

  // Animation controller
  const animate = (
    time: number,
    isMoving: boolean,
    isSprinting: boolean,
    isJumping: boolean,
    jumpProgress: number
  ) => {
    if (isJumping) {
      // Jump pose
      const jumpAngle = Math.sin(jumpProgress * Math.PI);
      spine.rotation.x = 0.15;
      head.rotation.x = -0.1;
      leftArm.rotation.x = -1.2;
      rightArm.rotation.x = -1.2;
      leftForearm.rotation.x = 0.8;
      rightForearm.rotation.x = 0.8;
      leftLeg.rotation.x = -0.6 * jumpAngle;
      rightLeg.rotation.x = 0.4 * jumpAngle;
      leftCalf.rotation.x = 0.9 * jumpAngle;
      rightCalf.rotation.x = 0.6 * jumpAngle;
      pelvis.position.y = 1.6 + jumpAngle * 2.2;
      return;
    }

    pelvis.position.y = 1.6;

    if (isMoving) {
      const speedMult = isSprinting ? 12 : 7;
      const t = time * speedMult;
      const legAngle = Math.sin(t) * (isSprinting ? 0.95 : 0.6);
      const armAngle = Math.sin(t) * (isSprinting ? 1.0 : 0.6);

      // Limbs swing opposite
      leftLeg.rotation.x = legAngle;
      rightLeg.rotation.x = -legAngle;

      leftCalf.rotation.x = Math.max(0, -Math.sin(t) * 0.9);
      rightCalf.rotation.x = Math.max(0, Math.sin(t) * 0.9);

      leftArm.rotation.x = -armAngle;
      rightArm.rotation.x = armAngle;

      leftForearm.rotation.x = 0.3 + Math.abs(armAngle) * 0.3;
      rightForearm.rotation.x = 0.3 + Math.abs(armAngle) * 0.3;

      // Torso lean and bounce
      spine.rotation.x = isSprinting ? 0.22 : 0.08;
      spine.rotation.y = Math.sin(t) * 0.1;
      pelvis.position.y = 1.6 + Math.abs(Math.sin(t * 2)) * (isSprinting ? 0.14 : 0.06);
      head.rotation.x = isSprinting ? -0.15 : -0.05;
    } else {
      // Idle breathing
      const breath = Math.sin(time * 2.2);
      spine.rotation.x = 0;
      spine.rotation.y = 0;
      pelvis.position.y = 1.6 + breath * 0.02;
      torso.scale.set(1 + breath * 0.015, 1, 1 + breath * 0.02);
      head.rotation.x = Math.sin(time * 1.5) * 0.04;
      head.rotation.y = Math.sin(time * 0.8) * 0.06;

      leftArm.rotation.x = Math.sin(time * 1.8) * 0.05;
      rightArm.rotation.x = -Math.sin(time * 1.8) * 0.05;
      leftArm.rotation.z = 0.08;
      rightArm.rotation.z = -0.08;

      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftCalf.rotation.x = 0;
      rightCalf.rotation.x = 0;
    }
  };

  return {
    root,
    spine,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftCalf,
    rightCalf,
    animate,
  };
}
