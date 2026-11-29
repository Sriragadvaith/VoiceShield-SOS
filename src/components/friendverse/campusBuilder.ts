import * as THREE from 'three';

export interface CollisionBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function buildCollegeCampus(scene: THREE.Scene): {
  collisionBoxes: CollisionBox[];
  lampLights: THREE.PointLight[];
  fountainWater: THREE.Mesh;
} {
  const collisionBoxes: CollisionBox[] = [];
  const lampLights: THREE.PointLight[] = [];

  // Helper to add collision box
  const addCollider = (x: number, z: number, width: number, depth: number) => {
    collisionBoxes.push({
      minX: x - width / 2 - 0.8,
      maxX: x + width / 2 + 0.8,
      minZ: z - depth / 2 - 0.8,
      maxZ: z + depth / 2 + 0.8,
    });
  };

  // Materials
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x3d6b38,
    roughness: 0.9,
    metalness: 0.05,
  });

  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xded8cc,
    roughness: 0.7,
    metalness: 0.1,
  });

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x222428,
    roughness: 0.8,
    metalness: 0.2,
  });

  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: 0xf5bd4f,
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x8e8b82,
    roughness: 0.8,
  });

  const brickMat = new THREE.MeshStandardMaterial({
    color: 0x8a382c,
    roughness: 0.85,
    metalness: 0.05,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd8d4cd,
    roughness: 0.6,
    metalness: 0.1,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1d3557,
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.75,
  });

  const modernWallMat = new THREE.MeshStandardMaterial({
    color: 0x2b2d42,
    roughness: 0.4,
    metalness: 0.4,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x333b47,
    roughness: 0.6,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4a2e18,
    roughness: 0.9,
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x2f6b32,
    roughness: 0.7,
  });

  const foliagePinkMat = new THREE.MeshStandardMaterial({
    color: 0xcc6b8e,
    roughness: 0.7,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.8,
    roughness: 0.3,
  });

  // 1. Campus Grounds (Grass base)
  const groundGeo = new THREE.PlaneGeometry(400, 400);
  const ground = new THREE.Mesh(groundGeo, grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Central Quad Plaza
  const plazaGeo = new THREE.PlaneGeometry(80, 80);
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.02, 0);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // 3. Campus Roads Network (Loop around the quad)
  const roadWidth = 14;
  const createRoad = (x: number, z: number, w: number, d: number) => {
    const roadGeo = new THREE.PlaneGeometry(w, d);
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.03, z);
    road.receiveShadow = true;
    scene.add(road);

    // Center dash lines
    if (w > d) {
      // Horizontal road
      const dashes = Math.floor(w / 6);
      for (let i = -dashes / 2; i <= dashes / 2; i++) {
        const dashGeo = new THREE.PlaneGeometry(3, 0.3);
        const dash = new THREE.Mesh(dashGeo, yellowLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(x + i * 6, 0.04, z);
        scene.add(dash);
      }
    } else {
      // Vertical road
      const dashes = Math.floor(d / 6);
      for (let i = -dashes / 2; i <= dashes / 2; i++) {
        const dashGeo = new THREE.PlaneGeometry(0.3, 3);
        const dash = new THREE.Mesh(dashGeo, yellowLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(x, 0.04, z + i * 6);
        scene.add(dash);
      }
    }
  };

  // South Road
  createRoad(0, 60, 240, roadWidth);
  // North Road
  createRoad(0, -60, 240, roadWidth);
  // East Road
  createRoad(90, 0, roadWidth, 134);
  // West Road
  createRoad(-90, 0, roadWidth, 134);

  // Sidewalks
  const createSidewalk = (x: number, z: number, w: number, d: number) => {
    const swGeo = new THREE.BoxGeometry(w, 0.2, d);
    const sw = new THREE.Mesh(swGeo, sidewalkMat);
    sw.position.set(x, 0.1, z);
    sw.receiveShadow = true;
    scene.add(sw);
  };

  createSidewalk(0, 51, 230, 3);
  createSidewalk(0, 69, 230, 3);
  createSidewalk(0, -51, 230, 3);
  createSidewalk(0, -69, 230, 3);
  createSidewalk(81, 0, 3, 120);
  createSidewalk(99, 0, 3, 120);
  createSidewalk(-81, 0, 3, 120);
  createSidewalk(-99, 0, 3, 120);

  // Diagonal pedestrian paths across the Quad
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc8c2b5, roughness: 0.7 });
  const diagPath1 = new THREE.Mesh(new THREE.PlaneGeometry(8, 110), pathMat);
  diagPath1.rotation.x = -Math.PI / 2;
  diagPath1.rotation.z = Math.PI / 4;
  diagPath1.position.set(0, 0.025, 0);
  diagPath1.receiveShadow = true;
  scene.add(diagPath1);

  const diagPath2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 110), pathMat);
  diagPath2.rotation.x = -Math.PI / 2;
  diagPath2.rotation.z = -Math.PI / 4;
  diagPath2.position.set(0, 0.025, 0);
  diagPath2.receiveShadow = true;
  scene.add(diagPath2);

  // 4. Central Ornamental Fountain
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, 0);

  // Outer stone rim
  const rimGeo = new THREE.CylinderGeometry(7, 7.5, 1, 32);
  const rim = new THREE.Mesh(rimGeo, stoneMat);
  rim.position.y = 0.5;
  rim.castShadow = true;
  rim.receiveShadow = true;
  fountainGroup.add(rim);

  // Water pool
  const waterGeo = new THREE.CylinderGeometry(6.6, 6.6, 0.8, 32);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3388bb,
    roughness: 0.1,
    metalness: 0.8,
    transparent: true,
    opacity: 0.85,
  });
  const fountainWater = new THREE.Mesh(waterGeo, waterMat);
  fountainWater.position.y = 0.6;
  fountainGroup.add(fountainWater);

  // Center column and tiered bowl
  const centerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 3.5, 16), stoneMat);
  centerCol.position.y = 1.75;
  centerCol.castShadow = true;
  fountainGroup.add(centerCol);

  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 1.8, 0.6, 24), stoneMat);
  topBowl.position.y = 3.2;
  topBowl.castShadow = true;
  fountainGroup.add(topBowl);

  const fountainTip = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), goldMat);
  fountainTip.position.y = 4.2;
  fountainGroup.add(fountainTip);

  scene.add(fountainGroup);
  addCollider(0, 0, 15, 15);

  // 5. Buildings
  // Building A: Main Academic Hall (North, classical college hall with grand portico)
  const buildMainHall = (x: number, z: number) => {
    const hall = new THREE.Group();
    hall.position.set(x, 0, z);

    // Main brick body
    const body = new THREE.Mesh(new THREE.BoxGeometry(60, 24, 28), brickMat);
    body.position.y = 12;
    body.castShadow = true;
    body.receiveShadow = true;
    hall.add(body);

    // Classical roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(38, 10, 4), roofMat);
    roof.position.y = 29;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.2, 1, 0.7);
    roof.castShadow = true;
    hall.add(roof);

    // Front Grand Steps
    for (let step = 0; step < 4; step++) {
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(32 - step * 2, 0.6, 16 - step * 2),
        stoneMat
      );
      stepMesh.position.set(0, 0.3 + step * 0.6, 14 + step * 0.6);
      stepMesh.receiveShadow = true;
      hall.add(stepMesh);
    }

    // Portico Pediment
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(18, 6, 3), stoneMat);
    pediment.position.set(0, 24, 18);
    pediment.rotation.z = Math.PI;
    pediment.rotation.y = Math.PI;
    pediment.scale.set(1, 0.6, 0.3);
    pediment.castShadow = true;
    hall.add(pediment);

    // 6 Classical Pillars
    for (let i = 0; i < 6; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 19, 16), stoneMat);
      col.position.set(-14 + i * 5.6, 11, 18);
      col.castShadow = true;
      col.receiveShadow = true;
      hall.add(col);
    }

    // Windows rows
    const winGeo = new THREE.PlaneGeometry(2.5, 4);
    for (let floor = 0; floor < 3; floor++) {
      for (let w = -4; w <= 4; w++) {
        if (Math.abs(w) > 2) {
          const win = new THREE.Mesh(winGeo, glassMat);
          win.position.set(w * 6, 6 + floor * 6, 14.1);
          hall.add(win);
        }
      }
    }

    scene.add(hall);
    addCollider(x, z, 64, 34);
  };

  buildMainHall(0, -96);

  // Building B: Science & Technology Complex (South, modern glass curtain facade)
  const buildScienceComplex = (x: number, z: number) => {
    const sci = new THREE.Group();
    sci.position.set(x, 0, z);

    // Main frame
    const base = new THREE.Mesh(new THREE.BoxGeometry(54, 28, 26), modernWallMat);
    base.position.y = 14;
    base.castShadow = true;
    base.receiveShadow = true;
    sci.add(base);

    // Glass curtain facade
    const glassFacade = new THREE.Mesh(new THREE.BoxGeometry(46, 22, 2), glassMat);
    glassFacade.position.set(0, 14, -13.1);
    sci.add(glassFacade);

    // Rooftop Astronomical Dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), stoneMat);
    dome.position.set(12, 28, 0);
    dome.castShadow = true;
    sci.add(dome);

    // Satellite Dish (Mission telemetry)
    const dish = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.5, 16, 1, true), goldMat);
    dish.position.set(-14, 30, 2);
    dish.rotation.x = Math.PI / 3;
    sci.add(dish);

    scene.add(sci);
    addCollider(x, z, 58, 30);
  };

  buildScienceComplex(0, 96);

  // Building C: Library & Clock Tower (West)
  const buildLibrary = (x: number, z: number) => {
    const lib = new THREE.Group();
    lib.position.set(x, 0, z);

    // Main body
    const body = new THREE.Mesh(new THREE.BoxGeometry(26, 18, 50), brickMat);
    body.position.y = 9;
    body.castShadow = true;
    body.receiveShadow = true;
    lib.add(body);

    // Clock Tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(12, 38, 12), stoneMat);
    tower.position.set(0, 19, 0);
    tower.castShadow = true;
    lib.add(tower);

    // Spire
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5, 12, 8), roofMat);
    spire.position.set(0, 44, 0);
    spire.castShadow = true;
    lib.add(spire);

    // 4 Clock Faces
    const clockGeo = new THREE.CircleGeometry(2.5, 24);
    const clockMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const handMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

    const clock1 = new THREE.Mesh(clockGeo, clockMat);
    clock1.position.set(6.05, 32, 0);
    clock1.rotation.y = Math.PI / 2;
    lib.add(clock1);

    const hand1 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.8), handMat);
    hand1.position.set(6.08, 32.5, 0);
    hand1.rotation.y = Math.PI / 2;
    hand1.rotation.z = Math.PI / 6;
    lib.add(hand1);

    scene.add(lib);
    addCollider(x, z, 30, 54);
  };

  buildLibrary(-124, 0);

  // Building D: Student Center & Dining Pavilion (East)
  const buildStudentCenter = (x: number, z: number) => {
    const center = new THREE.Group();
    center.position.set(x, 0, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(28, 16, 52), modernWallMat);
    body.position.y = 8;
    body.castShadow = true;
    body.receiveShadow = true;
    center.add(body);

    // Overhanging canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(32, 1, 36), roofMat);
    canopy.position.set(-6, 9, 0);
    canopy.castShadow = true;
    center.add(canopy);

    // Patio umbrellas & tables
    for (let p = -1; p <= 1; p++) {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1, 16), stoneMat);
      table.position.set(-18, 0.5, p * 12);
      center.add(table);

      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.2, 8), foliagePinkMat);
      umbrella.position.set(-18, 2.8, p * 12);
      center.add(umbrella);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), woodMat);
      pole.position.set(-18, 1.4, p * 12);
      center.add(pole);
    }

    scene.add(center);
    addCollider(x, z, 34, 56);
  };

  buildStudentCenter(124, 0);

  // 6. Detailed 3D Trees
  const treeGeoTrunk = new THREE.CylinderGeometry(0.4, 0.6, 4.5, 8);
  const treeGeoLeaves1 = new THREE.SphereGeometry(2.8, 8, 8);
  const treeGeoLeaves2 = new THREE.SphereGeometry(2.2, 8, 8);
  const treeGeoLeaves3 = new THREE.SphereGeometry(1.6, 8, 8);

  const plantTree = (x: number, z: number, isPink = false) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);

    const trunk = new THREE.Mesh(treeGeoTrunk, woodMat);
    trunk.position.y = 2.25;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const mat = isPink ? foliagePinkMat : foliageMat;

    const leaves1 = new THREE.Mesh(treeGeoLeaves1, mat);
    leaves1.position.y = 4.8;
    leaves1.castShadow = true;
    tree.add(leaves1);

    const leaves2 = new THREE.Mesh(treeGeoLeaves2, mat);
    leaves2.position.set(0.6, 6.2, 0.4);
    leaves2.castShadow = true;
    tree.add(leaves2);

    const leaves3 = new THREE.Mesh(treeGeoLeaves3, mat);
    leaves3.position.set(-0.4, 7.2, -0.3);
    leaves3.castShadow = true;
    tree.add(leaves3);

    scene.add(tree);
    addCollider(x, z, 1.5, 1.5);
  };

  // Plant groves of trees around quad lawns
  const treeCoords = [
    [-24, -24], [-32, -18], [-28, -32],
    [24, -24], [32, -18], [28, -32],
    [-24, 24], [-32, 18], [-28, 32],
    [24, 24], [32, 18], [28, 32],
    [-54, -14], [-54, 14], [54, -14], [54, 14],
    [-18, -44], [18, -44], [-18, 44], [18, 44],
    [-74, -38], [74, -38], [-74, 38], [74, 38],
  ];

  treeCoords.forEach(([tx, tz], i) => {
    plantTree(tx, tz, i % 4 === 0);
  });

  // 7. Campus Street Lamps with Warm Point Lights
  const lampGeoPole = new THREE.CylinderGeometry(0.12, 0.16, 6, 8);
  const lampGeoBulb = new THREE.SphereGeometry(0.35, 12, 12);
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe6a3 });

  const createStreetLamp = (x: number, z: number) => {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);

    const pole = new THREE.Mesh(lampGeoPole, modernWallMat);
    pole.position.y = 3;
    pole.castShadow = true;
    lamp.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 0.15), modernWallMat);
    arm.position.set(0.5, 5.8, 0);
    lamp.add(arm);

    const bulb = new THREE.Mesh(lampGeoBulb, lampBulbMat);
    bulb.position.set(1.0, 5.5, 0);
    lamp.add(bulb);

    const light = new THREE.PointLight(0xffe299, 1.8, 28, 1.2);
    light.position.set(x + 1.0, 5.5, z);
    light.castShadow = false; // keep performance optimal
    scene.add(light);
    lampLights.push(light);

    scene.add(lamp);
    addCollider(x, z, 0.8, 0.8);
  };

  const lampPositions = [
    [-42, -50], [0, -50], [42, -50],
    [-42, 50], [0, 50], [42, 50],
    [-80, -30], [-80, 0], [-80, 30],
    [80, -30], [80, 0], [80, 30],
  ];

  lampPositions.forEach(([lx, lz]) => {
    createStreetLamp(lx, lz);
  });

  // 8. Stone Quad Benches
  const benchGeo = new THREE.BoxGeometry(4.5, 0.5, 1.4);
  const benchLegGeo = new THREE.BoxGeometry(0.4, 0.8, 1.2);

  const placeBench = (x: number, z: number, rotY: number) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;

    const seat = new THREE.Mesh(benchGeo, stoneMat);
    seat.position.y = 1;
    seat.castShadow = true;
    bench.add(seat);

    const leg1 = new THREE.Mesh(benchLegGeo, stoneMat);
    leg1.position.set(-1.8, 0.4, 0);
    bench.add(leg1);

    const leg2 = new THREE.Mesh(benchLegGeo, stoneMat);
    leg2.position.set(1.8, 0.4, 0);
    bench.add(leg2);

    scene.add(bench);
    addCollider(x, z, 4.5, 1.5);
  };

  placeBench(-12, -12, Math.PI / 4);
  placeBench(12, -12, -Math.PI / 4);
  placeBench(-12, 12, (3 * Math.PI) / 4);
  placeBench(12, 12, -(3 * Math.PI) / 4);

  return { collisionBoxes, lampLights, fountainWater };
}
