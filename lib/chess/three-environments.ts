import * as THREE from "three";
import type { ChessEnvironmentId } from "./environments";

export type BuiltEnvironmentScenery = {
  group: THREE.Group;
  update?: (elapsedTime: number) => void;
};

export function buildEnvironmentScenery(
  envId: ChessEnvironmentId
): BuiltEnvironmentScenery {
  const group = new THREE.Group();

  if (envId === "classic-room") {
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.8, 0.5, 48),
      new THREE.MeshStandardMaterial({
        color: 0x2c1a12,
        roughness: 0.55,
        metalness: 0.08,
      })
    );
    table.position.y = -0.39;
    table.receiveShadow = true;
    group.add(table);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(11.5, 0.07, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.35,
        metalness: 0.75,
      })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.14;
    group.add(rim);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 70),
      new THREE.MeshStandardMaterial({ color: 0x120e0c, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.2;
    floor.receiveShadow = true;
    group.add(floor);

    return { group };
  }

  if (envId === "space") {
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 5.4, 0.45, 8),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    platform.position.y = -0.37;
    platform.receiveShadow = true;
    group.add(platform);

    const energyRing = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.05, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    energyRing.rotation.x = Math.PI / 2;
    energyRing.position.y = -0.25;
    group.add(energyRing);

    const starCount = 1200;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + ((i * 73) % 36);
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = Math.acos(1 - 2 * (((i * 29) % 100) / 100));
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xe2e8f0,
        size: 0.16,
        sizeAttenuation: true,
      })
    );
    group.add(stars);

    const planetGroup = new THREE.Group();
    planetGroup.position.set(-16, 8, -22);
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 28, 22),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.7,
        metalness: 0.1,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 6.1, 48),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        roughness: 0.6,
      })
    );
    ring.rotation.x = Math.PI / 2.6;
    ring.rotation.y = 0.25;
    planetGroup.add(planet, ring);
    group.add(planetGroup);

    return {
      group,
      update: (elapsed) => {
        stars.rotation.y = elapsed * 0.018;
        planetGroup.rotation.y = elapsed * 0.06;
      },
    };
  }

  if (envId === "cyber-neon") {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({
        color: 0x090414,
        roughness: 0.35,
        metalness: 0.5,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.65;
    floor.receiveShadow = true;
    group.add(floor);

    const grid = new THREE.GridHelper(64, 32, 0xe879f9, 0x22d3ee);
    grid.position.y = -0.64;
    group.add(grid);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.4, 10.2),
      new THREE.MeshStandardMaterial({
        color: 0x130b2e,
        roughness: 0.3,
        metalness: 0.7,
      })
    );
    plinth.position.y = -0.42;
    plinth.receiveShadow = true;
    group.add(plinth);

    const pillarPositions: [number, number][] = [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
    ];
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    pillarPositions.forEach(([px, pz]) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 6.5, 0.35),
        pillarMat
      );
      pillar.position.set(px, 2.6, pz);
      group.add(pillar);
    });

    return { group };
  }

  if (envId === "ocean-sunset") {
    const ocean = new THREE.Mesh(
      new THREE.CircleGeometry(55, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0c4a6e,
        roughness: 0.2,
        metalness: 0.75,
      })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.8;
    ocean.receiveShadow = true;
    group.add(ocean);

    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.6, 0.5, 32),
      new THREE.MeshStandardMaterial({
        color: 0x5c3a21,
        roughness: 0.78,
      })
    );
    deck.position.y = -0.42;
    deck.receiveShadow = true;
    group.add(deck);

    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    sun.position.set(-10, 4.5, -34);
    group.add(sun);

    return {
      group,
      update: (elapsed) => {
        ocean.position.y = -0.8 + Math.sin(elapsed * 0.9) * 0.04;
      },
    };
  }

  if (envId === "snow-peak") {
    const snowGround = new THREE.Mesh(
      new THREE.CircleGeometry(45, 48),
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.85,
      })
    );
    snowGround.rotation.x = -Math.PI / 2;
    snowGround.position.y = -0.65;
    snowGround.receiveShadow = true;
    group.add(snowGround);

    const stoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.4, 0.5, 16),
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.75,
      })
    );
    stoneBase.position.y = -0.4;
    stoneBase.receiveShadow = true;
    group.add(stoneBase);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x4b3621,
      roughness: 0.9,
    });
    const pineMat = new THREE.MeshStandardMaterial({
      color: 0x1e4d3b,
      roughness: 0.85,
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.8,
    });

    const pines: [number, number][] = [
      [-12, -10],
      [12, -9],
      [-13, 8],
      [11, 10],
      [0, -15],
    ];
    pines.forEach(([px, pz]) => {
      const tree = new THREE.Group();
      tree.position.set(px, -0.65, pz);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.35, 1.8, 8),
        trunkMat
      );
      trunk.position.y = 0.9;
      trunk.castShadow = true;
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(1.6, 3.2, 8),
        pineMat
      );
      body.position.y = 2.8;
      body.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 1.4, 8),
        snowCapMat
      );
      cap.position.y = 3.9;
      cap.castShadow = true;
      tree.add(trunk, body, cap);
      group.add(tree);
    });

    return { group };
  }

  if (envId === "desert-dunes") {
    const sand = new THREE.Mesh(
      new THREE.CircleGeometry(48, 48),
      new THREE.MeshStandardMaterial({
        color: 0xd99b52,
        roughness: 0.95,
      })
    );
    sand.rotation.x = -Math.PI / 2;
    sand.position.y = -0.65;
    sand.receiveShadow = true;
    group.add(sand);

    const sandstoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.5, 0.5, 12),
      new THREE.MeshStandardMaterial({
        color: 0x9a3412,
        roughness: 0.85,
      })
    );
    sandstoneBase.position.y = -0.4;
    sandstoneBase.receiveShadow = true;
    group.add(sandstoneBase);

    const pyramidMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.9,
    });
    const pyramids: [number, number, number][] = [
      [-18, -20, 4.5],
      [19, -22, 6.2],
      [0, -28, 3.6],
    ];
    pyramids.forEach(([px, pz, scale]) => {
      const pyr = new THREE.Mesh(
        new THREE.ConeGeometry(scale, scale * 1.1, 4),
        pyramidMat
      );
      pyr.position.set(px, -0.65 + scale * 0.55, pz);
      pyr.rotation.y = Math.PI / 4;
      pyr.castShadow = true;
      pyr.receiveShadow = true;
      group.add(pyr);
    });

    return { group };
  }

  // Park environment
  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(42, 48),
    new THREE.MeshStandardMaterial({
      color: 0x4d7c0f,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.65;
  grass.receiveShadow = true;
  group.add(grass);

  const stonePedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.2, 0.5, 32),
    new THREE.MeshStandardMaterial({
      color: 0x78716c,
      roughness: 0.85,
    })
  );
  stonePedestal.position.y = -0.4;
  stonePedestal.receiveShadow = true;
  group.add(stonePedestal);

  const treePositions: [number, number, number][] = [
    [-12, -0.65, -10],
    [13, -0.65, -9],
    [-14, -0.65, 8],
    [12, -0.65, 11],
    [0, -0.65, -16],
    [-4, -0.65, 15],
  ];

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4033,
    roughness: 0.9,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.85,
  });

  treePositions.forEach(([tx, ty, tz], idx) => {
    const tree = new THREE.Group();
    const scale = 0.85 + (idx % 3) * 0.2;
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.4, 2.2, 8),
      trunkMat
    );
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    const crownBottom = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 2.6, 8),
      foliageMat
    );
    crownBottom.position.y = 2.9;
    crownBottom.castShadow = true;

    const crownTop = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 2.1, 8),
      foliageMat
    );
    crownTop.position.y = 4.2;
    crownTop.castShadow = true;

    tree.add(trunk, crownBottom, crownTop);
    group.add(tree);
  });

  return { group };
}