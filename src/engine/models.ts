import * as THREE from 'three';
import { DecorPropDef, LevelDef, TileDef } from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface MaterialLibrary {
  stoneBody: THREE.MeshStandardMaterial;
  stoneTop: THREE.MeshStandardMaterial;
  stoneTrim: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  switchOff: THREE.MeshStandardMaterial;
  switchOn: THREE.MeshStandardMaterial;
  crystalGoal: THREE.MeshPhysicalMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  cloak: THREE.MeshStandardMaterial;
  porcelain: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  palette: LevelDef['palette'],
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): MaterialLibrary {
  const stoneBody = new THREE.MeshStandardMaterial({
    color: palette.stoneWarm,
    map: textures.stoneAlbedo,
    roughnessMap: textures.stoneRoughness,
    roughness: 0.84,
    metalness: 0.04,
  });

  const stoneTop = new THREE.MeshStandardMaterial({
    color: palette.stoneLight,
    map: textures.tileTopAlbedo,
    roughnessMap: textures.stoneRoughness,
    roughness: 0.72,
    metalness: 0.05,
  });

  const stoneTrim = new THREE.MeshStandardMaterial({
    color: palette.stoneTrim,
    map: textures.stoneAlbedo,
    roughness: 0.78,
    metalness: 0.08,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xd9ad5b,
    roughness: 0.24,
    metalness: 0.92,
  });

  const switchOff = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.45,
  });

  const switchOn = new THREE.MeshStandardMaterial({
    color: 0x62e6c5,
    emissive: 0x35c9a4,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.4,
  });

  const crystalGoal = new THREE.MeshPhysicalMaterial({
    color: 0x74d8ff,
    emissive: 0x2277aa,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    ior: 1.75,
    transmission: isSoftwareGl ? 0 : 0.75,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.78 : 1.0,
    thickness: 1.2,
  });

  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffb74d,
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.1,
  });

  const cloak = new THREE.MeshStandardMaterial({
    color: 0x2c425e,
    roughness: 0.82,
    metalness: 0.05,
  });

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xfaf4ea,
    roughness: 0.45,
    metalness: 0.04,
  });

  const foliage = new THREE.MeshStandardMaterial({
    color: 0x608568,
    roughness: 0.88,
    metalness: 0.02,
  });

  const all = [
    stoneBody,
    stoneTop,
    stoneTrim,
    brass,
    switchOff,
    switchOn,
    crystalGoal,
    lanternGlow,
    cloak,
    porcelain,
    foliage,
  ];

  return {
    stoneBody,
    stoneTop,
    stoneTrim,
    brass,
    switchOff,
    switchOn,
    crystalGoal,
    lanternGlow,
    cloak,
    porcelain,
    foliage,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}

/**
 * Composite 7-part Pilgrim character with bottom-center pivot (y = 0 at soles).
 */
export function createPilgrimModel(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet,
): { group: THREE.Group; bodyGroup: THREE.Group; lanternOrb: THREE.Mesh } {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Contact shadow disc flush at y = 0.015
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowGeo = new THREE.PlaneGeometry(0.74, 0.74);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  shadowPlane.renderOrder = 2;
  root.add(shadowPlane);

  // 2. Flowing flared cloak via LatheGeometry (bottom at y = 0.02)
  const cloakPts = [
    new THREE.Vector2(0.001, 0.02),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.18, 0.25),
    new THREE.Vector2(0.14, 0.48),
    new THREE.Vector2(0.095, 0.62),
  ];
  const cloakGeo = new THREE.LatheGeometry(cloakPts, 24);
  const cloakMesh = new THREE.Mesh(cloakGeo, mats.cloak);
  cloakMesh.castShadow = true;
  cloakMesh.receiveShadow = true;
  bodyGroup.add(cloakMesh);

  // 3. Brass shoulder collar ring
  const collarGeo = new THREE.TorusGeometry(0.105, 0.02, 10, 24);
  const collar = new THREE.Mesh(collarGeo, mats.brass);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.62;
  collar.castShadow = true;
  bodyGroup.add(collar);

  // 4. Porcelain head
  const headGeo = new THREE.SphereGeometry(0.1, 20, 16);
  const head = new THREE.Mesh(headGeo, mats.porcelain);
  head.position.y = 0.73;
  head.castShadow = true;
  bodyGroup.add(head);

  // 5. Pointed Pilgrim Hat with brim (LatheGeometry)
  const hatPts = [
    new THREE.Vector2(0.2, 0.77),
    new THREE.Vector2(0.125, 0.79),
    new THREE.Vector2(0.105, 0.86),
    new THREE.Vector2(0.055, 1.02),
    new THREE.Vector2(0.001, 1.16),
  ];
  const hatGeo = new THREE.LatheGeometry(hatPts, 24);
  const hat = new THREE.Mesh(hatGeo, mats.porcelain);
  hat.castShadow = true;
  bodyGroup.add(hat);

  // 6. Brass hat finial bead
  const finialGeo = new THREE.SphereGeometry(0.024, 12, 12);
  const finial = new THREE.Mesh(finialGeo, mats.brass);
  finial.position.y = 1.165;
  bodyGroup.add(finial);

  // 7. Floating miniature lantern orb beside Pilgrim
  const lanternGeo = new THREE.OctahedronGeometry(0.055, 0);
  const lanternOrb = new THREE.Mesh(lanternGeo, mats.lanternGlow);
  lanternOrb.position.set(0.22, 0.56, 0.14);
  bodyGroup.add(lanternOrb);

  return { group: root, bodyGroup, lanternOrb };
}

export interface TileVisualRefs {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  switchPad?: THREE.Mesh;
  goalAstrolabe?: {
    outerRing: THREE.Mesh;
    innerRing: THREE.Mesh;
    crystal: THREE.Mesh;
  };
}

/**
 * Builds a multi-part chamfered architectural tile block centered at (0, 0, 0),
 * with walkable top face at y = +0.5.
 */
export function createWalkableTileVisual(
  tile: TileDef,
  mats: MaterialLibrary,
  isCrankTile: boolean,
): TileVisualRefs {
  const group = new THREE.Group();

  // 1. Recessed main stone body (height 0.84, bottom at -0.5, top at +0.34)
  const bodyGeo = new THREE.BoxGeometry(0.94, 0.84, 0.94);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.stoneBody);
  bodyMesh.position.y = -0.08;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // 2. Architectural trim band around upper lip (y = +0.365)
  const trimGeo = new THREE.BoxGeometry(0.98, 0.05, 0.98);
  const trimMesh = new THREE.Mesh(trimGeo, isCrankTile ? mats.brass : mats.stoneTrim);
  trimMesh.position.y = 0.365;
  trimMesh.castShadow = true;
  trimMesh.receiveShadow = true;
  group.add(trimMesh);

  // 3. Precision top walkable slab (top surface strictly at y = +0.500!)
  const topGeo = new THREE.BoxGeometry(1.0, 0.11, 1.0);
  const topMesh = new THREE.Mesh(topGeo, mats.stoneTop);
  topMesh.position.y = 0.445; // 0.445 + 0.055 = 0.500
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // 4. Invisible/clean hit proxy on top surface for reliable raycasting
  topMesh.userData.tileId = tile.id;

  // 5. Reachability / hover ring indicator (offset +0.012 above y=0.5)
  const ringGeo = new THREE.RingGeometry(0.18, 0.25, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xd99b38,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.512;
  ringMesh.renderOrder = 3;
  group.add(ringMesh);

  let switchPad: THREE.Mesh | undefined;
  let goalAstrolabe: TileVisualRefs['goalAstrolabe'];

  if (tile.kind === 'switch') {
    // Stepped brass socket + glowing pressure pad
    const socketGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.04, 24);
    const socket = new THREE.Mesh(socketGeo, mats.brass);
    socket.position.y = 0.52;
    socket.receiveShadow = true;
    group.add(socket);

    const padGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.06, 20);
    switchPad = new THREE.Mesh(padGeo, mats.switchOff.clone());
    switchPad.position.y = 0.56;
    switchPad.castShadow = true;
    group.add(switchPad);
  }

  if (tile.kind === 'goal') {
    // Sacred Astrolabe Altar (5-part celestial mechanism)
    const daisGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.08, 8);
    const dais = new THREE.Mesh(daisGeo, mats.stoneTrim);
    dais.position.y = 0.54;
    dais.receiveShadow = true;
    group.add(dais);

    // 4 slender corner obelisk pins
    const pinGeo = new THREE.CylinderGeometry(0.025, 0.04, 0.55, 6);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const pin = new THREE.Mesh(pinGeo, mats.brass);
      pin.position.set(Math.cos(ang) * 0.34, 0.82, Math.sin(ang) * 0.34);
      pin.castShadow = true;
      group.add(pin);
    }

    const outerGeo = new THREE.TorusGeometry(0.29, 0.02, 10, 32);
    const outerRing = new THREE.Mesh(outerGeo, mats.brass);
    outerRing.position.y = 1.08;
    outerRing.castShadow = true;
    group.add(outerRing);

    const innerGeo = new THREE.TorusGeometry(0.21, 0.016, 10, 28);
    const innerRing = new THREE.Mesh(innerGeo, mats.brass);
    innerRing.position.y = 1.08;
    group.add(innerRing);

    const crysGeo = new THREE.OctahedronGeometry(0.14, 0);
    const crystal = new THREE.Mesh(crysGeo, mats.crystalGoal);
    crystal.position.y = 1.08;
    crystal.castShadow = true;
    group.add(crystal);

    goalAstrolabe = { outerRing, innerRing, crystal };
  }

  return { group, hitMesh: topMesh, ringMesh, switchPad, goalAstrolabe };
}

/**
 * Composite 6-part interactive Brass Crank Wheel beneath/at a rotatable pivot.
 */
export function createCrankHandleGroup(
  crankId: string,
  mats: MaterialLibrary,
): { group: THREE.Group; hitProxy: THREE.Mesh; wheelMesh: THREE.Group } {
  const root = new THREE.Group();

  // 1. Stone pedestal drum below the bridge
  const drumGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.55, 16);
  const drum = new THREE.Mesh(drumGeo, mats.stoneTrim);
  drum.position.y = -0.75;
  drum.castShadow = true;
  root.add(drum);

  // 2. Vertical brass axle shaft
  const shaftGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.35, 16);
  const shaft = new THREE.Mesh(shaftGeo, mats.brass);
  shaft.position.y = -0.95;
  shaft.castShadow = true;
  root.add(shaft);

  // 3. Spoked brass steering wheel (interactive visual centerpiece)
  const wheelMesh = new THREE.Group();
  wheelMesh.position.y = -1.35;
  root.add(wheelMesh);

  const rimGeo = new THREE.TorusGeometry(0.76, 0.055, 12, 36);
  const rim = new THREE.Mesh(rimGeo, mats.brass);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  wheelMesh.add(rim);

  // 4 radial spokes + handle pegs extending outward
  const spokeGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.56, 10);
  for (let i = 0; i < 2; i++) {
    const spoke = new THREE.Mesh(spokeGeo, mats.brass);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (i * Math.PI) / 2;
    spoke.castShadow = true;
    wheelMesh.add(spoke);
  }

  const pegGeo = new THREE.SphereGeometry(0.085, 14, 12);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const peg = new THREE.Mesh(pegGeo, mats.lanternGlow);
    peg.position.set(Math.cos(ang) * 0.84, 0, Math.sin(ang) * 0.84);
    wheelMesh.add(peg);
  }

  // 4. Generous invisible raycast cylinder around the wheel + axle for easy mobile tapping/dragging
  const hitGeo = new THREE.CylinderGeometry(1.28, 1.28, 0.9, 16);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.y = -1.25;
  hitProxy.userData.crankId = crankId;
  root.add(hitProxy);

  return { group: root, hitProxy, wheelMesh };
}

/**
 * Architectural background & support props (pillars, beveled arches, obelisks, planters).
 */
export function createDecorProp(prop: DecorPropDef, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.position.set(prop.x, prop.y, prop.z);
  if (prop.rotY) g.rotation.y = prop.rotY;

  if (prop.type === 'pillar') {
    const h = prop.height ?? 3.5;
    // Extending downward beneath the tile block (top at y = -0.5)
    const shaftGeo = new THREE.CylinderGeometry(0.24, 0.28, h, 12);
    const shaft = new THREE.Mesh(shaftGeo, mats.stoneBody);
    shaft.position.y = -0.5 - h / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    const capGeo = new THREE.BoxGeometry(0.68, 0.14, 0.68);
    const cap = new THREE.Mesh(capGeo, mats.stoneTrim);
    cap.position.y = -0.57;
    g.add(cap);
  } else if (prop.type === 'arch') {
    // Extruded Romanesque stone arch spanning over a tile
    const shape = new THREE.Shape();
    shape.moveTo(-0.52, 0);
    shape.lineTo(-0.52, 1.45);
    shape.lineTo(0.52, 1.45);
    shape.lineTo(0.52, 0);
    shape.lineTo(0.35, 0);
    shape.lineTo(0.35, 0.92);
    shape.absarc(0, 0.92, 0.35, 0, Math.PI, false);
    shape.lineTo(-0.35, 0);
    shape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    archGeo.translate(0, 0, -0.11);
    const archMesh = new THREE.Mesh(archGeo, mats.stoneTrim);
    archMesh.position.y = 0.5;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);
  } else if (prop.type === 'obelisk') {
    const h = prop.height ?? 1.8;
    const baseGeo = new THREE.BoxGeometry(0.55, 0.3, 0.55);
    const base = new THREE.Mesh(baseGeo, mats.stoneTrim);
    base.position.y = 0.15;
    g.add(base);

    const spireGeo = new THREE.CylinderGeometry(0.06, 0.2, h, 4);
    const spire = new THREE.Mesh(spireGeo, mats.stoneBody);
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 0.3 + h / 2;
    spire.castShadow = true;
    g.add(spire);

    const tipGeo = new THREE.OctahedronGeometry(0.09, 0);
    const tip = new THREE.Mesh(tipGeo, mats.brass);
    tip.position.y = 0.3 + h + 0.1;
    g.add(tip);
  } else if (prop.type === 'planter') {
    const potGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.32, 12);
    const pot = new THREE.Mesh(potGeo, mats.stoneTrim);
    pot.position.y = 0.66;
    g.add(pot);

    const bushGeo = new THREE.IcosahedronGeometry(0.28, 1);
    const bush = new THREE.Mesh(bushGeo, mats.foliage);
    bush.position.y = 0.95;
    bush.castShadow = true;
    g.add(bush);
  }

  return g;
}

/**
 * Sky gradient backdrop shader dome (follows Three.js fundamentals cleanly).
 */
export function createSkyBackdrop(skyTop: string, skyBottom: string): THREE.Mesh {
  const geo = new THREE.SphereGeometry(95, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(skyTop) },
      bottomColor: { value: new THREE.Color(skyBottom) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = smoothstep(-0.25, 0.55, h);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}
