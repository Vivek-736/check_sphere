"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Chess, type Square } from "chess.js";
import {
  CHESS_ENVIRONMENTS,
  type ChessEnvironmentId,
} from "@/lib/chess/environments";
import {
  buildEnvironmentScenery,
  type BuiltEnvironmentScenery,
} from "@/lib/chess/three-environments";
import {
  createChessPieceMesh,
  createPieceMaterials,
  disposeObject3D,
} from "@/lib/chess/three-pieces";

export type CameraPreset = "white" | "black" | "top" | "isometric";

type ValidMoveTarget = {
  to: Square;
  isCapture: boolean;
};

export type TutorOverlay = {
  arrow?: { from: Square; to: Square } | null;
};

type ChessBoard3DProps = {
  fen: string;
  environment: ChessEnvironmentId;
  selectedSquare: Square | null;
  validMoves: ValidMoveTarget[];
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  cameraPreset: { id: CameraPreset; seq: number };
  tutorOverlay?: TutorOverlay;
  onSquareClick: (square: Square) => void;
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

function squareToWorld(square: Square): THREE.Vector3 {
  const fileIdx = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const rankNum = Number(square[1]);
  return new THREE.Vector3(fileIdx - 3.5, 0, 3.5 - (rankNum - 1));
}

function getCameraPresetPosition(preset: CameraPreset): {
  pos: THREE.Vector3;
  target: THREE.Vector3;
} {
  switch (preset) {
    case "black":
      return {
        pos: new THREE.Vector3(0, 8.5, -10.5),
        target: new THREE.Vector3(0, 0, 0),
      };
    case "top":
      return {
        pos: new THREE.Vector3(0, 13.5, 0.01),
        target: new THREE.Vector3(0, 0, 0),
      };
    case "isometric":
      return {
        pos: new THREE.Vector3(7.5, 8.5, 8.5),
        target: new THREE.Vector3(0, 0, 0),
      };
    case "white":
    default:
      return {
        pos: new THREE.Vector3(0, 8.5, 10.5),
        target: new THREE.Vector3(0, 0, 0),
      };
  }
}

export function ChessBoard3D({
  fen,
  environment,
  selectedSquare,
  validMoves,
  lastMove,
  checkSquare,
  cameraPreset,
  tutorOverlay,
  onSquareClick,
}: ChessBoard3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSquareClickRef = useRef(onSquareClick);

  useEffect(() => {
    onSquareClickRef.current = onSquareClick;
  }, [onSquareClick]);

  const sceneHandlesRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    ambientLight: THREE.AmbientLight;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    boardFrame: THREE.Mesh;
    tileMeshes: Map<Square, { mesh: THREE.Mesh; isDark: boolean }>;
    piecesGroup: THREE.Group;
    highlightsGroup: THREE.Group;
    sceneryRoot: THREE.Group;
    sceneryController: BuiltEnvironmentScenery | null;
    pieceMaterials: { whiteMat: THREE.Material; blackMat: THREE.Material };
    cameraGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
    movingAnim: {
      mesh: THREE.Object3D;
      from: THREE.Vector3;
      to: THREE.Vector3;
      progress: number;
    } | null;
  } | null>(null);

  // 1. Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.25, 160);
    const initialCam = getCameraPresetPosition("white");
    camera.position.copy(initialCam.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialCam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 6;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.update();

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x222222, 0.65);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 40;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 0.55);
    rimLight.position.set(-8, 6, -9);

    scene.add(ambientLight, hemiLight, keyLight, rimLight);

    // Board frame
    const frameGeo = new THREE.BoxGeometry(8.8, 0.28, 8.8);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x3d2415,
      roughness: 0.48,
      metalness: 0.1,
    });
    
    const boardFrame = new THREE.Mesh(frameGeo, frameMat);
    boardFrame.position.y = -0.15;
    boardFrame.receiveShadow = true;
    boardFrame.castShadow = true;
    scene.add(boardFrame);

    // 8x8 Square tiles
    const tileGeo = new THREE.BoxGeometry(1, 0.12, 1);
    const tileMeshes = new Map<Square, { mesh: THREE.Mesh; isDark: boolean }>();
    const interactiveMeshes: THREE.Object3D[] = [];

    for (let rank = 1; rank <= 8; rank++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${FILES[f]}${rank}` as Square;
        const isDark = (f + (rank - 1)) % 2 === 0;
        const tileMat = new THREE.MeshStandardMaterial({
          color: isDark ? 0x6b442a : 0xeadbc8,
          roughness: 0.55,
          metalness: 0.05,
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        const pos = squareToWorld(sq);
        tile.position.set(pos.x, -0.06, pos.z);
        tile.receiveShadow = true;
        tile.userData.square = sq;
        scene.add(tile);
        tileMeshes.set(sq, { mesh: tile, isDark });
        interactiveMeshes.push(tile);
      }
    }

    const piecesGroup = new THREE.Group();
    const highlightsGroup = new THREE.Group();
    const sceneryRoot = new THREE.Group();
    scene.add(piecesGroup, highlightsGroup, sceneryRoot);

    const pieceMaterials = createPieceMaterials();

    sceneHandlesRef.current = {
      scene,
      camera,
      controls,
      ambientLight,
      hemiLight,
      keyLight,
      rimLight,
      boardFrame,
      tileMeshes,
      piecesGroup,
      highlightsGroup,
      sceneryRoot,
      sceneryController: null,
      pieceMaterials,
      cameraGoal: null,
      movingAnim: null,
    };

    // Cancel camera preset lerp if user starts manual orbit/pan
    const handleControlsStart = () => {
      if (sceneHandlesRef.current) {
        sceneHandlesRef.current.cameraGoal = null;
      }
    };
    controls.addEventListener("start", handleControlsStart);

    // Raycasted click selection (distinguish click from drag)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const targets = [...interactiveMeshes, ...piecesGroup.children];
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length === 0) return;

      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.square) {
        obj = obj.parent;
      }
      if (obj?.userData.square) {
        onSquareClickRef.current(obj.userData.square as Square);
      }
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    // ResizeObserver for responsive container & fullscreen changes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    // Render loop
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const handles = sceneHandlesRef.current;

      if (handles) {
        if (handles.cameraGoal) {
          camera.position.lerp(handles.cameraGoal.pos, 0.1);
          controls.target.lerp(handles.cameraGoal.target, 0.1);
          if (camera.position.distanceTo(handles.cameraGoal.pos) < 0.03) {
            camera.position.copy(handles.cameraGoal.pos);
            controls.target.copy(handles.cameraGoal.target);
            handles.cameraGoal = null;
          }
        }

        if (handles.movingAnim) {
          handles.movingAnim.progress = Math.min(
            1,
            handles.movingAnim.progress + delta * 5.5
          );
          const t = handles.movingAnim.progress;
          const eased = 1 - Math.pow(1 - t, 3);
          handles.movingAnim.mesh.position.lerpVectors(
            handles.movingAnim.from,
            handles.movingAnim.to,
            eased
          );
          handles.movingAnim.mesh.position.y = Math.sin(t * Math.PI) * 0.45;
          if (t >= 1) {
            handles.movingAnim.mesh.position.copy(handles.movingAnim.to);
            handles.movingAnim = null;
          }
        }

        handles.sceneryController?.update?.(elapsed);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", handleControlsStart);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      controls.dispose();

      disposeObject3D(scene);
      pieceMaterials.whiteMat.dispose();
      pieceMaterials.blackMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sceneHandlesRef.current = null;
    };
  }, []);

  // 2. Switch 3D environment / backdrop / lighting without touching game state
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    const cfg = CHESS_ENVIRONMENTS[environment];
    handles.scene.background = new THREE.Color(cfg.backgroundColor);
    handles.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);

    handles.ambientLight.color.setHex(cfg.ambientColor);
    handles.ambientLight.intensity = cfg.ambientIntensity;
    handles.hemiLight.color.setHex(cfg.hemiSkyColor);
    handles.hemiLight.groundColor.setHex(cfg.hemiGroundColor);
    handles.hemiLight.intensity = cfg.hemiIntensity;

    handles.keyLight.color.setHex(cfg.keyLightColor);
    handles.keyLight.intensity = cfg.keyLightIntensity;
    handles.keyLight.position.set(...cfg.keyLightPosition);
    handles.rimLight.color.setHex(cfg.rimLightColor);
    handles.rimLight.intensity = cfg.rimLightIntensity;

    (handles.boardFrame.material as THREE.MeshStandardMaterial).color.setHex(
      cfg.boardFrameColor
    );

    handles.tileMeshes.forEach(({ mesh, isDark }) => {
      (mesh.material as THREE.MeshStandardMaterial).color.setHex(
        isDark ? cfg.darkSquareColor : cfg.lightSquareColor
      );
    });

    // Replace scenery group
    while (handles.sceneryRoot.children.length > 0) {
      const child = handles.sceneryRoot.children[0];
      handles.sceneryRoot.remove(child);
      disposeObject3D(child);
    }
    const built = buildEnvironmentScenery(environment);
    handles.sceneryController = built;
    handles.sceneryRoot.add(built.group);
  }, [environment]);

  // 3. Sync 3D pieces with FEN board state & animate latest move
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    handles.movingAnim = null;
    while (handles.piecesGroup.children.length > 0) {
      const child = handles.piecesGroup.children[0];
      handles.piecesGroup.remove(child);
      child.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
        }
      });
    }

    const chess = new Chess(fen);
    const board = chess.board();

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const piece = board[r][f];
        if (!piece) continue;
        const sq = `${FILES[f]}${8 - r}` as Square;
        const mesh = createChessPieceMesh(
          piece.type,
          piece.color,
          handles.pieceMaterials
        );
        const targetPos = squareToWorld(sq);
        mesh.userData.square = sq;

        if (lastMove && lastMove.to === sq) {
          const fromPos = squareToWorld(lastMove.from);
          mesh.position.copy(fromPos);
          handles.movingAnim = {
            mesh,
            from: fromPos,
            to: targetPos,
            progress: 0,
          };
        } else {
          mesh.position.copy(targetPos);
        }

        handles.piecesGroup.add(mesh);
      }
    }
  }, [fen, lastMove]);

  // 4. Update 3D square highlights (selected, valid moves, last move, check)
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    while (handles.highlightsGroup.children.length > 0) {
      const child = handles.highlightsGroup.children[0];
      handles.highlightsGroup.remove(child);
      disposeObject3D(child);
    }

    const addSquareOverlay = (square: Square, color: number, opacity: number) => {
      const pos = squareToWorld(square);
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.92),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(pos.x, 0.006, pos.z);
      handles.highlightsGroup.add(plane);
    };

    if (lastMove) {
      addSquareOverlay(lastMove.from, 0xf59e0b, 0.25);
      addSquareOverlay(lastMove.to, 0xf59e0b, 0.32);
    }

    if (checkSquare) {
      addSquareOverlay(checkSquare, 0xef4444, 0.52);
    }

    if (selectedSquare) {
      addSquareOverlay(selectedSquare, 0xfbbf24, 0.48);
    }

    for (const move of validMoves) {
      const pos = squareToWorld(move.to);
      if (move.isCapture) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.32, 0.43, 28),
          new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, 0.01, pos.z);
        handles.highlightsGroup.add(ring);
      } else {
        const dot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20),
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.78,
            depthWrite: false,
          })
        );
        dot.position.set(pos.x, 0.012, pos.z);
        handles.highlightsGroup.add(dot);
      }
    }

    // 3D Tutor Arrow Overlay
    if (tutorOverlay?.arrow && tutorOverlay.arrow.from !== tutorOverlay.arrow.to) {
      const fromPos = squareToWorld(tutorOverlay.arrow.from);
      const toPos = squareToWorld(tutorOverlay.arrow.to);
      const dir = new THREE.Vector3().subVectors(toPos, fromPos);
      const fullDist = dir.length();
      if (fullDist > 0.2) {
        const unitDir = dir.clone().normalize();
        const arrowColor = 0x10b981;
        const headLength = 0.36;
        const shaftLength = Math.max(0.1, fullDist - headLength);

        const arrowMat = new THREE.MeshStandardMaterial({
          color: arrowColor,
          emissive: 0x059669,
          emissiveIntensity: 0.9,
          roughness: 0.25,
          transparent: true,
          opacity: 0.9,
        });

        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.065, shaftLength, 14),
          arrowMat
        );
        const shaftCenter = fromPos
          .clone()
          .addScaledVector(unitDir, shaftLength / 2);
        shaft.position.set(shaftCenter.x, 0.14, shaftCenter.z);
        shaft.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          unitDir
        );

        const head = new THREE.Mesh(
          new THREE.ConeGeometry(0.17, headLength, 16),
          arrowMat
        );
        const headCenter = fromPos
          .clone()
          .addScaledVector(unitDir, shaftLength + headLength / 2);
        head.position.set(headCenter.x, 0.14, headCenter.z);
        head.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          unitDir
        );

        handles.highlightsGroup.add(shaft, head);
      }
    }
  }, [selectedSquare, validMoves, lastMove, checkSquare, tutorOverlay]);

  // 5. Trigger smooth camera preset transitions
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles || cameraPreset.seq === 0) return;
    handles.cameraGoal = getCameraPresetPosition(cameraPreset.id);
  }, [cameraPreset]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab select-none"
    />
  );
}