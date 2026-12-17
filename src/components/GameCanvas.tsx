import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  buildMovementGraph,
  buildWorldNodes,
  findPathBFS,
  getReachableTileIds,
  PathStep,
  VIEW_LABELS,
  VIEW_ORDER,
} from '../engine/graphSolver';
import {
  createCrankHandleGroup,
  createDecorProp,
  createMaterialLibrary,
  createPilgrimModel,
  createSkyBackdrop,
  createWalkableTileVisual,
  MaterialLibrary,
  TileVisualRefs,
} from '../engine/models';
import { createProceduralTextures } from '../engine/textures';
import { LevelDef, Vec3Tuple, ViewDirection, WorldTileNode } from '../types/game';

const ISO_ELEVATION = Math.atan(1 / Math.SQRT2); // ~35.264 deg
const CAM_DISTANCE = 28;
const STEP_DURATION = 0.23;

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _mouse = new THREE.Vector2();
const _dummy = new THREE.Object3D();

function wrapAngleDiff(target: number, current: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function findNearestView(azimuth: number): ViewDirection {
  let bestView: ViewDirection = 'NE';
  let bestDist = Infinity;
  for (const v of VIEW_ORDER) {
    const d = Math.abs(wrapAngleDiff(VIEW_LABELS[v].azimuth, azimuth));
    if (d < bestDist) {
      bestDist = d;
      bestView = v;
    }
  }
  return bestView;
}

function getIdealFrustumSize(aspect: number): number {
  const minWidth = 13.8;
  const minHeight = 14.5;
  return Math.max(minHeight, minWidth / Math.max(aspect, 0.35));
}

function triggerHaptic(ms = 12) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}

export interface GameCanvasProps {
  level: LevelDef;
  resetCounter: number;
  targetView: ViewDirection;
  isPlaying: boolean;
  onViewChange: (view: ViewDirection) => void;
  onOpticalLinksChange: (count: number) => void;
  onStepCountChange: (steps: number) => void;
  onCrankBlockedNotice: () => void;
  onLevelComplete: (steps: number, opticalCrossings: number) => void;
}

interface BurstParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export function GameCanvas({
  level,
  resetCounter,
  targetView,
  isPlaying,
  onViewChange,
  onOpticalLinksChange,
  onStepCountChange,
  onCrankBlockedNotice,
  onLevelComplete,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Sync latest callbacks and props to refs so WebGL mount runs once
  const propsRef = useRef({
    level,
    targetView,
    isPlaying,
    onViewChange,
    onOpticalLinksChange,
    onStepCountChange,
    onCrankBlockedNotice,
    onLevelComplete,
  });
  propsRef.current = {
    level,
    targetView,
    isPlaying,
    onViewChange,
    onOpticalLinksChange,
    onStepCountChange,
    onCrankBlockedNotice,
    onLevelComplete,
  };

  // Exposed imperative handle for resetting/switching level
  const sceneCtrlRef = useRef<{
    loadLevel: (lvl: LevelDef) => void;
    setTargetView: (v: ViewDirection) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment reflection for brass & crystals
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Orthographic camera (portrait-aware so narrow phones never clip the monument)
    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    let baseFrustum = getIdealFrustumSize(aspect);
    let zoomFactor = 1.0;
    let targetZoomFactor = 1.0;
    let frustumSize = baseFrustum * zoomFactor;
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      160,
    );

    // 3-Point Studio Lighting (warm key + cool hemisphere + subtle rim)
    const hemiLight = new THREE.HemisphereLight(0xd9e8f7, 0x706172, 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d8, 1.55);
    keyLight.position.set(16, 26, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 70;
    const sd = 14;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight(0xa3c9ee, 0.55);
    rimLight.position.set(-14, 10, -16);
    scene.add(rimLight);

    // Textures
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Ambient floating distant stone shards (InstancedMesh)
    const shardCount = 26;
    const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xe8dfd5,
      roughness: 0.78,
      metalness: 0.08,
    });
    const shardsMesh = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    const shardSeeds: Array<{ x: number; y: number; z: number; s: number; spd: number; ph: number }> = [];
    for (let i = 0; i < shardCount; i++) {
      const ang = (i / shardCount) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 11 + Math.random() * 14;
      shardSeeds.push({
        x: Math.cos(ang) * rad,
        y: -4 + Math.random() * 11,
        z: Math.sin(ang) * rad,
        s: 0.45 + Math.random() * 1.15,
        spd: 0.25 + Math.random() * 0.45,
        ph: Math.random() * Math.PI * 2,
      });
      _dummy.position.set(shardSeeds[i].x, shardSeeds[i].y, shardSeeds[i].z);
      _dummy.scale.setScalar(shardSeeds[i].s);
      _dummy.updateMatrix();
      shardsMesh.setMatrixAt(i, _dummy.matrix);
    }
    shardsMesh.computeBoundingSphere();
    shardsMesh.frustumCulled = false;
    scene.add(shardsMesh);

    // Pooled optical-seam burst particles
    const POOL_SIZE = 48;
    const burstPool: BurstParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
    }));
    const burstPositions = new Float32Array(POOL_SIZE * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0xffdf8c,
      size: 0.42,
      map: textures.sparkleParticle,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.frustumCulled = false;
    burstPoints.renderOrder = 6;
    scene.add(burstPoints);

    function spawnBurst(worldX: number, worldY: number, worldZ: number, count = 12) {
      let spawned = 0;
      for (const p of burstPool) {
        if (!p.active) {
          p.active = true;
          p.pos.set(
            worldX + (Math.random() - 0.5) * 0.4,
            worldY + 0.1,
            worldZ + (Math.random() - 0.5) * 0.4,
          );
          p.vel.set(
            (Math.random() - 0.5) * 1.3,
            0.9 + Math.random() * 1.4,
            (Math.random() - 0.5) * 1.3,
          );
          p.life = 0;
          p.maxLife = 0.65 + Math.random() * 0.4;
          spawned++;
          if (spawned >= count) break;
        }
      }
    }

    // Active level state inside WebGL closure
    let levelGroup: THREE.Group | null = null;
    let skyMesh: THREE.Mesh | null = null;
    let materials: MaterialLibrary | null = null;

    let currentLevel: LevelDef = propsRef.current.level;
    let centerTarget = new THREE.Vector3(0, 1, 0);
    let currentAzimuth = VIEW_LABELS[currentLevel.initialView].azimuth;
    let targetAzimuth = currentAzimuth;
    let snappedView: ViewDirection = currentLevel.initialView;
    let isDraggingSky = false;

    const crankGroups = new Map<
      string,
      {
        pivotGroup: THREE.Group;
        wheelMesh: THREE.Group;
        targetRotSteps: number;
        currentAngle: number;
        desiredAngle: number;
      }
    >();
    const elevGroups = new Map<
      string,
      {
        group: THREE.Group;
        switchId: string;
        targetOffset: Vec3Tuple;
        currentOffset: THREE.Vector3;
      }
    >();

    const tileVisuals = new Map<string, TileVisualRefs>();
    let tileHitMeshes: THREE.Mesh[] = [];
    let crankHitProxies: THREE.Mesh[] = [];

    // Gameplay simulation state
    let crankRots: Record<string, number> = {};
    let activeSwitches: Record<string, boolean> = {};
    let worldNodes: WorldTileNode[] = [];
    let reachableIds = new Set<string>();
    let prevOpticalSignature = '';

    let pilgrimModel: ReturnType<typeof createPilgrimModel> | null = null;
    let pilgrimTileId = '';
    let pathQueue: Array<{
      fromNode: WorldTileNode;
      step: PathStep;
    }> = [];
    let walkProgress = 0;
    let stepCount = 0;
    let opticalCrossings = 0;
    let levelWon = false;
    let winAnimTime = 0;

    let hoveredTileId: string | null = null;
    let hoveredCrankId: string | null = null;

    function recomputeGraph(emitEffects: boolean) {
      worldNodes = buildWorldNodes(currentLevel, crankRots, activeSwitches);

      // Check if camera & cranks are settled
      const angleDiff = Math.abs(wrapAngleDiff(VIEW_LABELS[snappedView].azimuth, currentAzimuth));
      let cranksSettled = true;
      crankGroups.forEach((c) => {
        if (Math.abs(c.desiredAngle - c.currentAngle) > 0.04) cranksSettled = false;
      });
      let elevSettled = true;
      elevGroups.forEach((e) => {
        const isOn = Boolean(activeSwitches[e.switchId]);
        const tx = isOn ? e.targetOffset.x : 0;
        const ty = isOn ? e.targetOffset.y : 0;
        const tz = isOn ? e.targetOffset.z : 0;
        if (
          Math.abs(e.currentOffset.x - tx) > 0.04 ||
          Math.abs(e.currentOffset.y - ty) > 0.04 ||
          Math.abs(e.currentOffset.z - tz) > 0.04
        ) {
          elevSettled = false;
        }
      });

      const isAligned = !isDraggingSky && angleDiff < 0.04 && cranksSettled && elevSettled;
      const { adjacency, opticalPairs } = buildMovementGraph(worldNodes, snappedView, isAligned);
      reachableIds = getReachableTileIds(adjacency, pilgrimTileId);

      const sig = opticalPairs
        .map((p) => [p.a.id, p.b.id].sort().join(':'))
        .sort()
        .join('|');

      if (emitEffects && sig !== prevOpticalSignature && opticalPairs.length > 0) {
        soundEngine.playAlignmentChord();
        for (const pair of opticalPairs) {
          spawnBurst(pair.a.worldX, pair.a.worldY + 0.55, pair.a.worldZ, 10);
          spawnBurst(pair.b.worldX, pair.b.worldY + 0.55, pair.b.worldZ, 10);
        }
      }
      prevOpticalSignature = sig;
      propsRef.current.onOpticalLinksChange(opticalPairs.length);

      return { adjacency, opticalPairs, isAligned };
    }

    function refreshTileHighlights() {
      const isIdle = pathQueue.length === 0 && !levelWon && propsRef.current.isPlaying;
      tileVisuals.forEach((vis, id) => {
        const mat = vis.ringMesh.material as THREE.MeshBasicMaterial;
        if (!isIdle || id === pilgrimTileId) {
          mat.opacity = 0;
          return;
        }
        const isReachable = reachableIds.has(id);
        const isHovered = hoveredTileId === id;
        if (isHovered && isReachable) {
          mat.color.setHex(0x3ec9a7);
          mat.opacity = 0.92;
          vis.ringMesh.scale.setScalar(1.22);
        } else if (isHovered && !isReachable) {
          mat.color.setHex(0xc46458);
          mat.opacity = 0.55;
          vis.ringMesh.scale.setScalar(1.0);
        } else if (isReachable) {
          mat.color.setHex(0xd99b38);
          mat.opacity = 0.34;
          vis.ringMesh.scale.setScalar(0.85);
        } else {
          mat.opacity = 0;
        }
      });
    }

    function disposeCurrentLevel() {
      if (levelGroup) {
        levelGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
          }
        });
        scene.remove(levelGroup);
        levelGroup = null;
      }
      if (skyMesh) {
        skyMesh.geometry.dispose();
        (skyMesh.material as THREE.Material).dispose();
        scene.remove(skyMesh);
        skyMesh = null;
      }
      if (materials) {
        materials.dispose();
        materials = null;
      }
      crankGroups.clear();
      elevGroups.clear();
      tileVisuals.clear();
      tileHitMeshes = [];
      crankHitProxies = [];
    }

    function loadLevel(lvl: LevelDef) {
      disposeCurrentLevel();
      currentLevel = lvl;

      // Fog & Sky
      scene.fog = new THREE.FogExp2(lvl.palette.fogColor, 0.013);
      skyMesh = createSkyBackdrop(lvl.palette.skyTop, lvl.palette.skyBottom);
      scene.add(skyMesh);

      materials = createMaterialLibrary(lvl.palette, textures, isSoftwareGl);
      levelGroup = new THREE.Group();
      scene.add(levelGroup);

      crankRots = {};
      activeSwitches = {};
      pathQueue = [];
      walkProgress = 0;
      stepCount = 0;
      opticalCrossings = 0;
      levelWon = false;
      winAnimTime = 0;
      prevOpticalSignature = '';
      propsRef.current.onStepCountChange(0);

      // Compute level bounding center for smooth camera framing
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      const expandBounds = (x: number, y: number, z: number) => {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      };

      // Static tiles
      const staticGroup = new THREE.Group();
      levelGroup.add(staticGroup);
      let startTileId = lvl.staticTiles[0]?.id ?? '';

      for (const t of lvl.staticTiles) {
        expandBounds(t.x, t.y, t.z);
        if (t.kind === 'start') startTileId = t.id;
        const vis = createWalkableTileVisual(t, materials, false);
        vis.group.position.set(t.x, t.y, t.z);
        staticGroup.add(vis.group);
        tileVisuals.set(t.id, vis);
        tileHitMeshes.push(vis.hitMesh);
      }

      // Cranks
      for (const crank of lvl.cranks) {
        crankRots[crank.id] = crank.initialRot;
        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(crank.pivot.x, crank.pivot.y, crank.pivot.z);
        const startRad = (crank.initialRot * Math.PI) / 2;
        pivotGroup.rotation.y = startRad;
        levelGroup.add(pivotGroup);

        for (const t of crank.tiles) {
          expandBounds(crank.pivot.x + t.x, crank.pivot.y + t.y, crank.pivot.z + t.z);
          const vis = createWalkableTileVisual(t, materials, true);
          vis.group.position.set(t.x, t.y, t.z);
          pivotGroup.add(vis.group);
          tileVisuals.set(t.id, vis);
          tileHitMeshes.push(vis.hitMesh);
        }

        const handle = createCrankHandleGroup(crank.id, materials);
        pivotGroup.add(handle.group);
        crankHitProxies.push(handle.hitProxy);

        crankGroups.set(crank.id, {
          pivotGroup,
          wheelMesh: handle.wheelMesh,
          targetRotSteps: crank.initialRot,
          currentAngle: startRad,
          desiredAngle: startRad,
        });
      }

      // Elevators
      for (const elev of lvl.elevators) {
        const eGroup = new THREE.Group();
        levelGroup.add(eGroup);
        for (const t of elev.tiles) {
          expandBounds(t.x, t.y, t.z);
          expandBounds(
            t.x + elev.offsetWhenActive.x,
            t.y + elev.offsetWhenActive.y,
            t.z + elev.offsetWhenActive.z,
          );
          const vis = createWalkableTileVisual(t, materials, false);
          vis.group.position.set(t.x, t.y, t.z);
          eGroup.add(vis.group);
          tileVisuals.set(t.id, vis);
          tileHitMeshes.push(vis.hitMesh);
        }
        elevGroups.set(elev.id, {
          group: eGroup,
          switchId: elev.switchId,
          targetOffset: elev.offsetWhenActive,
          currentOffset: new THREE.Vector3(0, 0, 0),
        });
      }

      // Decor props
      for (const prop of lvl.decor) {
        const dGroup = createDecorProp(prop, materials);
        staticGroup.add(dGroup);
      }

      // Center camera target
      centerTarget.set((minX + maxX) / 2, (minY + maxY) / 2 + 0.5, (minZ + maxZ) / 2);
      keyLight.target.position.copy(centerTarget);

      // Pilgrim character
      pilgrimModel = createPilgrimModel(materials, textures);
      levelGroup.add(pilgrimModel.group);
      pilgrimTileId = startTileId;

      snappedView = lvl.initialView;
      targetAzimuth = VIEW_LABELS[snappedView].azimuth;
      currentAzimuth = targetAzimuth;

      recomputeGraph(false);
      const startNode = worldNodes.find((n) => n.id === pilgrimTileId);
      if (startNode) {
        pilgrimModel.group.position.set(startNode.worldX, startNode.worldY + 0.5, startNode.worldZ);
      }
      refreshTileHighlights();

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    }

    sceneCtrlRef.current = {
      loadLevel,
      setTargetView: (v: ViewDirection) => {
        snappedView = v;
        targetAzimuth = VIEW_LABELS[v].azimuth;
      },
    };

    // Raycaster & Multi-Touch / Pointer Input
    const raycaster = new THREE.Raycaster();
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;
    let wasPinching = false;

    let pointerDown = false;
    let primaryPointerId: number | null = null;
    let downX = 0;
    let downY = 0;
    let prevX = 0;
    let activeDragCrank: string | null = null;
    let crankDragged = false;
    let skyDragged = false;

    function updateMouseNDC(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function rotateCrank(crankId: string, deltaStep: number) {
      if (levelWon || !propsRef.current.isPlaying) return;
      // Prevent turning a crank if the Pilgrim is currently standing on or walking onto its tiles
      const standingNode = worldNodes.find((n) => n.id === pilgrimTileId);
      const walkingOnto = pathQueue.some((p) => p.step.node.groupKey === `crank:${crankId}`);
      if (standingNode?.groupKey === `crank:${crankId}` || walkingOnto) {
        soundEngine.playBlocked();
        triggerHaptic(20);
        propsRef.current.onCrankBlockedNotice();
        return;
      }
      const cg = crankGroups.get(crankId);
      if (!cg) return;
      cg.targetRotSteps = (((cg.targetRotSteps + deltaStep) % 4) + 4) % 4;
      cg.desiredAngle += deltaStep * (Math.PI / 2);
      crankRots[crankId] = cg.targetRotSteps;
      soundEngine.playCrankTurn();
      triggerHaptic(14);
      recomputeGraph(false);
      refreshTileHighlights();
    }

    let lastHoverTime = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch-to-zoom on mobile
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchStartDist > 10) {
          const ratio = pinchStartDist / Math.max(dist, 10);
          targetZoomFactor = THREE.MathUtils.clamp(pinchStartZoom * ratio, 0.68, 1.5);
        }
        return;
      }

      if (!propsRef.current.isPlaying || levelWon) return;

      if (pointerDown && e.pointerId === primaryPointerId && !wasPinching) {
        const dx = e.clientX - prevX;
        const totalDist = Math.hypot(e.clientX - downX, e.clientY - downY);
        prevX = e.clientX;

        if (activeDragCrank) {
          if (Math.abs(e.clientX - downX) > 22 && !crankDragged) {
            crankDragged = true;
            rotateCrank(activeDragCrank, e.clientX > downX ? 1 : -1);
          }
          return;
        }

        if (totalDist > 10) {
          skyDragged = true;
          isDraggingSky = true;
          currentAzimuth -= dx * 0.009;
          targetAzimuth = currentAzimuth;
          const nearest = findNearestView(currentAzimuth);
          if (nearest !== snappedView) {
            snappedView = nearest;
            propsRef.current.onViewChange(nearest);
          }
        }
        return;
      }

      if (e.pointerType === 'touch') return;

      // Throttled hover feedback for mouse users
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouse, camera);

      const crankHits = raycaster.intersectObjects(crankHitProxies, false);
      if (crankHits.length > 0) {
        hoveredCrankId = crankHits[0].object.userData.crankId as string;
        hoveredTileId = null;
        renderer.domElement.style.cursor = 'grab';
        refreshTileHighlights();
        return;
      }
      hoveredCrankId = null;

      const tileHits = raycaster.intersectObjects(tileHitMeshes, false);
      if (tileHits.length > 0) {
        const tid = tileHits[0].object.userData.tileId as string;
        hoveredTileId = tid;
        renderer.domElement.style.cursor = reachableIds.has(tid) ? 'pointer' : 'not-allowed';
      } else {
        hoveredTileId = null;
        renderer.domElement.style.cursor = 'default';
      }
      refreshTileHighlights();
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchStartZoom = targetZoomFactor;
        wasPinching = true;
        activeDragCrank = null;
        isDraggingSky = false;
        return;
      }

      if (!propsRef.current.isPlaying || levelWon) return;
      pointerDown = true;
      primaryPointerId = e.pointerId;
      wasPinching = false;
      downX = e.clientX;
      downY = e.clientY;
      prevX = e.clientX;
      activeDragCrank = null;
      crankDragged = false;
      skyDragged = false;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouse, camera);

      const crankHits = raycaster.intersectObjects(crankHitProxies, false);
      if (crankHits.length > 0) {
        activeDragCrank = crankHits[0].object.userData.crankId as string;
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        pinchStartDist = 0;
      }

      if (e.pointerId !== primaryPointerId || !pointerDown) return;
      pointerDown = false;
      primaryPointerId = null;

      if (wasPinching) {
        if (activePointers.size === 0) wasPinching = false;
        const nearest = findNearestView(currentAzimuth);
        snappedView = nearest;
        targetAzimuth = VIEW_LABELS[nearest].azimuth;
        propsRef.current.onViewChange(nearest);
        return;
      }

      if (activeDragCrank) {
        if (!crankDragged) {
          rotateCrank(activeDragCrank, 1);
        }
        activeDragCrank = null;
        renderer.domElement.style.cursor = 'grab';
        return;
      }

      if (skyDragged) {
        isDraggingSky = false;
        const nearest = findNearestView(currentAzimuth);
        snappedView = nearest;
        targetAzimuth = VIEW_LABELS[nearest].azimuth;
        propsRef.current.onViewChange(nearest);
        return;
      }

      // Clean tap/click -> check tile click
      if (!propsRef.current.isPlaying || levelWon) return;
      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouse, camera);
      const tileHits = raycaster.intersectObjects(tileHitMeshes, false);
      if (tileHits.length > 0) {
        const targetId = tileHits[0].object.userData.tileId as string;
        if (targetId === pilgrimTileId) return;

        if (pathQueue.length > 0) return;

        const { adjacency } = recomputeGraph(false);
        const path = findPathBFS(worldNodes, adjacency, pilgrimTileId, targetId);
        if (path && path.length > 0) {
          const nodeMap = new Map(worldNodes.map((n) => [n.id, n]));
          let prev = nodeMap.get(pilgrimTileId)!;
          pathQueue = path.map((step) => {
            const item = { fromNode: prev, step };
            prev = step.node;
            return item;
          });
          walkProgress = 0;
          refreshTileHighlights();
        } else {
          soundEngine.playBlocked();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoomFactor = THREE.MathUtils.clamp(targetZoomFactor + e.deltaY * 0.0008, 0.68, 1.5);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      const asp = w / h;
      baseFrustum = getIdealFrustumSize(asp);
      frustumSize = baseFrustum * zoomFactor;
      camera.left = (-frustumSize * asp) / 2;
      camera.right = (frustumSize * asp) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    // Main Simulation Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = clock.elapsedTime;

      // 1. Smoothly damp camera azimuth & zoom
      if (!isDraggingSky) {
        const diff = wrapAngleDiff(targetAzimuth, currentAzimuth);
        if (Math.abs(diff) > 0.0005) {
          currentAzimuth += diff * (1 - Math.exp(-9.5 * dt));
        } else {
          currentAzimuth = targetAzimuth;
        }
      }

      if (Math.abs(targetZoomFactor - zoomFactor) > 0.002) {
        zoomFactor = THREE.MathUtils.damp(zoomFactor, targetZoomFactor, 9, dt);
        const asp = container!.clientWidth / Math.max(container!.clientHeight, 1);
        frustumSize = baseFrustum * zoomFactor;
        camera.left = (-frustumSize * asp) / 2;
        camera.right = (frustumSize * asp) / 2;
        camera.top = frustumSize / 2;
        camera.bottom = -frustumSize / 2;
        camera.updateProjectionMatrix();
      }

      // Slow ambient sway on Title Screen
      const titleOffset = propsRef.current.isPlaying ? 0 : Math.sin(elapsed * 0.45) * 0.08;
      const az = currentAzimuth + titleOffset;
      const horiz = CAM_DISTANCE * Math.cos(ISO_ELEVATION);
      camera.position.set(
        centerTarget.x + horiz * Math.sin(az),
        centerTarget.y + CAM_DISTANCE * Math.sin(ISO_ELEVATION),
        centerTarget.z + horiz * Math.cos(az),
      );
      camera.lookAt(centerTarget);

      // 2. Damp Crank Rotations & Hover highlight
      let mechanismChanged = false;
      crankGroups.forEach((cg, id) => {
        const prevAngle = cg.currentAngle;
        if (Math.abs(cg.desiredAngle - cg.currentAngle) > 0.001) {
          cg.currentAngle = THREE.MathUtils.damp(cg.currentAngle, cg.desiredAngle, 11, dt);
          cg.pivotGroup.rotation.y = cg.currentAngle;
          if (Math.abs(cg.desiredAngle - prevAngle) > 0.04 && Math.abs(cg.desiredAngle - cg.currentAngle) <= 0.04) {
            mechanismChanged = true;
          }
        }
        const targetScale = hoveredCrankId === id ? 1.09 : 1.0;
        const s = THREE.MathUtils.damp(cg.wheelMesh.scale.x, targetScale, 12, dt);
        cg.wheelMesh.scale.setScalar(s);
      });

      // 3. Damp Elevators
      elevGroups.forEach((eg) => {
        const isOn = Boolean(activeSwitches[eg.switchId]);
        const tx = isOn ? eg.targetOffset.x : 0;
        const ty = isOn ? eg.targetOffset.y : 0;
        const tz = isOn ? eg.targetOffset.z : 0;
        const prevDist = Math.hypot(eg.currentOffset.x - tx, eg.currentOffset.y - ty, eg.currentOffset.z - tz);
        eg.currentOffset.x = THREE.MathUtils.damp(eg.currentOffset.x, tx, 6.5, dt);
        eg.currentOffset.y = THREE.MathUtils.damp(eg.currentOffset.y, ty, 6.5, dt);
        eg.currentOffset.z = THREE.MathUtils.damp(eg.currentOffset.z, tz, 6.5, dt);
        eg.group.position.copy(eg.currentOffset);
        const newDist = Math.hypot(eg.currentOffset.x - tx, eg.currentOffset.y - ty, eg.currentOffset.z - tz);
        if (prevDist > 0.04 && newDist <= 0.04) {
          mechanismChanged = true;
        }
      });

      // Check optical alignment continuously as camera settles
      const angleDiff = Math.abs(wrapAngleDiff(targetAzimuth, currentAzimuth));
      if (!isDraggingSky && (angleDiff < 0.04 || mechanismChanged)) {
        recomputeGraph(true);
        refreshTileHighlights();
      }

      // 4. Animate Pilgrim Traversal
      if (pilgrimModel) {
        pilgrimModel.lanternOrb.position.y = 0.56 + Math.sin(elapsed * 3.1) * 0.04;

        if (levelWon) {
          winAnimTime += dt;
          pilgrimModel.bodyGroup.position.y = Math.min(winAnimTime * 0.35, 0.32) + Math.sin(elapsed * 4) * 0.05;
          pilgrimModel.bodyGroup.rotation.y += dt * 2.4;
        } else if (pathQueue.length > 0) {
          walkProgress += dt / STEP_DURATION;
          const active = pathQueue[0];

          if (walkProgress >= 1) {
            // Arrived at tile
            pilgrimTileId = active.step.node.id;
            if (active.step.edgeType === 'optical') {
              opticalCrossings++;
            }
            stepCount++;
            propsRef.current.onStepCountChange(stepCount);
            soundEngine.playStep();

            // Check switch activation
            if (active.step.node.kind === 'switch' && active.step.node.switchId) {
              const swId = active.step.node.switchId;
              if (!activeSwitches[swId]) {
                activeSwitches[swId] = true;
                soundEngine.playSwitchActivate();
                const vis = tileVisuals.get(active.step.node.id);
                if (vis?.switchPad && materials) {
                  vis.switchPad.material = materials.switchOn;
                  vis.switchPad.position.y = 0.525;
                }
                spawnBurst(active.step.node.worldX, active.step.node.worldY + 0.6, active.step.node.worldZ, 16);
              }
            }

            pathQueue.shift();
            walkProgress = 0;

            if (pathQueue.length === 0) {
              pilgrimModel.bodyGroup.position.y = 0;
              pilgrimModel.group.position.set(
                active.step.node.worldX,
                active.step.node.worldY + 0.5,
                active.step.node.worldZ,
              );
              recomputeGraph(true);
              refreshTileHighlights();

              if (active.step.node.kind === 'goal') {
                levelWon = true;
                soundEngine.playVictory();
                spawnBurst(active.step.node.worldX, active.step.node.worldY + 1.0, active.step.node.worldZ, 28);
                propsRef.current.onLevelComplete(stepCount, opticalCrossings);
              }
            }
          } else {
            // Mid-step interpolation
            const t = walkProgress;
            const from = active.fromNode;
            const to = active.step.node;

            if (active.step.edgeType === 'physical') {
              _vecA.set(from.worldX, from.worldY + 0.5, from.worldZ);
              _vecB.set(to.worldX, to.worldY + 0.5, to.worldZ);
              pilgrimModel.group.position.lerpVectors(_vecA, _vecB, t);
              const faceYaw = Math.atan2(_vecB.x - _vecA.x, _vecB.z - _vecA.z);
              pilgrimModel.bodyGroup.rotation.y = faceYaw;
            } else {
              // Seamless optical-illusion crossing across depth gap at t = 0.5!
              const sf = active.step.seamFrom!;
              const st = active.step.seamTo!;
              if (t < 0.5) {
                const subT = t * 2;
                _vecA.set(from.worldX, from.worldY + 0.5, from.worldZ);
                _vecB.set(sf.x, sf.y, sf.z);
                pilgrimModel.group.position.lerpVectors(_vecA, _vecB, subT);
                pilgrimModel.bodyGroup.rotation.y = Math.atan2(_vecB.x - _vecA.x, _vecB.z - _vecA.z);
              } else {
                const subT = (t - 0.5) * 2;
                _vecA.set(st.x, st.y, st.z);
                _vecB.set(to.worldX, to.worldY + 0.5, to.worldZ);
                pilgrimModel.group.position.lerpVectors(_vecA, _vecB, subT);
                pilgrimModel.bodyGroup.rotation.y = Math.atan2(_vecB.x - _vecA.x, _vecB.z - _vecA.z);
              }
            }
            pilgrimModel.bodyGroup.position.y = Math.abs(Math.sin(t * Math.PI)) * 0.08;
          }
        } else {
          // Idle breathing
          pilgrimModel.bodyGroup.position.y = Math.sin(elapsed * 2.2) * 0.015;
        }
      }

      // 5. Animate Goal Astrolabe & Ambient Shards
      tileVisuals.forEach((vis) => {
        if (vis.goalAstrolabe) {
          vis.goalAstrolabe.outerRing.rotation.y = elapsed * 0.65;
          vis.goalAstrolabe.outerRing.rotation.x = Math.sin(elapsed * 0.5) * 0.35;
          vis.goalAstrolabe.innerRing.rotation.z = -elapsed * 0.9;
          vis.goalAstrolabe.crystal.rotation.y = elapsed * 1.1;
          vis.goalAstrolabe.crystal.position.y = 1.08 + Math.sin(elapsed * 2.4) * 0.05;
        }
      });

      for (let i = 0; i < shardCount; i++) {
        const sdItem = shardSeeds[i];
        _dummy.position.set(
          sdItem.x,
          sdItem.y + Math.sin(elapsed * sdItem.spd + sdItem.ph) * 0.35,
          sdItem.z,
        );
        _dummy.rotation.set(elapsed * 0.15 + sdItem.ph, elapsed * 0.22, 0);
        _dummy.scale.setScalar(sdItem.s);
        _dummy.updateMatrix();
        shardsMesh.setMatrixAt(i, _dummy.matrix);
      }
      shardsMesh.instanceMatrix.needsUpdate = true;

      // 6. Update Pooled Burst Particles
      let dirtyBurst = false;
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = burstPool[i];
        if (p.active) {
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            burstPositions[i * 3 + 1] = -999;
          } else {
            p.pos.addScaledVector(p.vel, dt);
            p.vel.y -= 0.4 * dt;
            burstPositions[i * 3] = p.pos.x;
            burstPositions[i * 3 + 1] = p.pos.y;
            burstPositions[i * 3 + 2] = p.pos.z;
          }
          dirtyBurst = true;
        } else {
          burstPositions[i * 3 + 1] = -999;
        }
      }
      if (dirtyBurst) {
        burstGeo.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      disposeCurrentLevel();
      shardGeo.dispose();
      shardMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      textures.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  // Reload level when level.id or resetCounter changes
  useEffect(() => {
    sceneCtrlRef.current?.loadLevel(level);
  }, [level, resetCounter]);

  // Sync external view changes (buttons / keyboard A & D)
  useEffect(() => {
    sceneCtrlRef.current?.setTargetView(targetView);
  }, [targetView]);

  return <div ref={mountRef} className="w-full h-full relative select-none" />;
}
