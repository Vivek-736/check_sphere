import * as THREE from "three";
import type { Color, PieceSymbol } from "chess.js";

export function createPieceMaterials() {
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf5efe6,
    roughness: 0.32,
    metalness: 0.08,
  });

  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x1f242d,
    roughness: 0.28,
    metalness: 0.16,
  });

  return { whiteMat, blackMat };
}

function addLatheBody(
  group: THREE.Group,
  points: [number, number][],
  material: THREE.Material
) {
  const vectors = points.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(vectors, 24);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function createChessPieceMesh(
  type: PieceSymbol,
  color: Color,
  materials: { whiteMat: THREE.Material; blackMat: THREE.Material }
): THREE.Group {
  const group = new THREE.Group();
  const mat = color === "w" ? materials.whiteMat : materials.blackMat;

  switch (type) {
    case "p": {
      addLatheBody(
        group,
        [
          [0, 0],
          [0.32, 0],
          [0.32, 0.08],
          [0.24, 0.14],
          [0.22, 0.2],
          [0.12, 0.56],
          [0.18, 0.6],
          [0.1, 0.65],
        ],
        mat
      );
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), mat);
      head.position.y = 0.78;
      head.castShadow = true;
      head.receiveShadow = true;
      group.add(head);
      break;
    }

    case "r": {
      addLatheBody(
        group,
        [
          [0, 0],
          [0.35, 0],
          [0.35, 0.09],
          [0.27, 0.16],
          [0.22, 0.24],
          [0.19, 0.72],
          [0.26, 0.8],
          [0.26, 0.96],
          [0.18, 0.96],
          [0.18, 0.88],
          [0, 0.88],
        ],
        mat
      );
      // Crenellations
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        const merlon = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.12, 0.1),
          mat
        );
        merlon.position.set(
          Math.cos(angle) * 0.21,
          1.01,
          Math.sin(angle) * 0.21
        );
        merlon.rotation.y = -angle;
        merlon.castShadow = true;
        merlon.receiveShadow = true;
        group.add(merlon);
      }
      break;
    }

    case "n": {
      addLatheBody(
        group,
        [
          [0, 0],
          [0.35, 0],
          [0.35, 0.09],
          [0.26, 0.16],
          [0.22, 0.26],
          [0.17, 0.42],
          [0, 0.42],
        ],
        mat
      );
      const neck = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.44, 0.3),
        mat
      );
      neck.position.set(0, 0.6, 0.02);
      neck.rotation.x = 0.22;
      neck.castShadow = true;
      neck.receiveShadow = true;
      group.add(neck);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.24, 0.42),
        mat
      );
      head.position.set(0, 0.86, 0.1);
      head.rotation.x = 0.3;
      head.castShadow = true;
      head.receiveShadow = true;
      group.add(head);

      const earGeo = new THREE.ConeGeometry(0.05, 0.14, 8);
      const leftEar = new THREE.Mesh(earGeo, mat);
      leftEar.position.set(-0.07, 1.02, -0.02);
      leftEar.castShadow = true;
      const rightEar = new THREE.Mesh(earGeo, mat);
      rightEar.position.set(0.07, 1.02, -0.02);
      rightEar.castShadow = true;
      group.add(leftEar, rightEar);

      // Face Black pieces toward White (negative Z) and White toward Black (positive Z)
      group.rotation.y = color === "w" ? 0 : Math.PI;
      break;
    }

    case "b": {
      addLatheBody(
        group,
        [
          [0, 0],
          [0.34, 0],
          [0.34, 0.09],
          [0.26, 0.16],
          [0.22, 0.24],
          [0.13, 0.72],
          [0.21, 0.76],
          [0.14, 0.82],
        ],
        mat
      );
      const mitre = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 16),
        mat
      );
      mitre.scale.set(0.95, 1.35, 0.95);
      mitre.position.y = 0.98;
      mitre.castShadow = true;
      mitre.receiveShadow = true;
      group.add(mitre);

      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        mat
      );
      finial.position.y = 1.21;
      finial.castShadow = true;
      group.add(finial);
      break;
    }

    case "q": {
      addLatheBody(
        group,
        [
          [0, 0],
          [0.37, 0],
          [0.37, 0.1],
          [0.28, 0.18],
          [0.23, 0.26],
          [0.14, 0.84],
          [0.24, 0.92],
          [0.27, 1.08],
          [0.16, 1.08],
          [0, 1.02],
        ],
        mat
      );
      const crownDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 18, 14),
        mat
      );
      crownDome.position.y = 1.08;
      crownDome.castShadow = true;
      group.add(crownDome);

      const topOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 14, 12),
        mat
      );
      topOrb.position.y = 1.27;
      topOrb.castShadow = true;
      group.add(topOrb);
      break;
    }

    case "k": {
      addLatheBody(
        group,
        [
          [0, 0],
          [0.38, 0],
          [0.38, 0.1],
          [0.29, 0.18],
          [0.24, 0.26],
          [0.15, 0.92],
          [0.25, 1.02],
          [0.26, 1.15],
          [0, 1.15],
        ],
        mat
      );
      const crossV = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.24, 0.07),
        mat
      );
      crossV.position.y = 1.28;
      crossV.castShadow = true;
      const crossH = new THREE.Mesh(
        new THREE.BoxGeometry(0.19, 0.065, 0.07),
        mat
      );
      crossH.position.y = 1.31;
      crossH.castShadow = true;
      group.add(crossV, crossH);
      break;
    }
  }

  return group;
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}